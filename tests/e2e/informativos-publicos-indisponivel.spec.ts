// T029 (RF-013, RF-014 da 008): TUDO que não é público tem UMA só cara: HTTP 404 e o mesmo HTML. A imagem de
// quem não é público também dá o mesmo 404. Só dados fictícios.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { criarInformativoDireto, criarMinisterio, diaEm, haDias, limparInformativos } from "./ajuda/informativos";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const sufixo = `${Date.now()}`.slice(-6);
const UUID_INEXISTENTE = "00000000-0000-0000-0000-00000000f0f0";

test.use({ storageState: { cookies: [], origins: [] } });

/** Tira do HTML o que muda a cada requisição (identificadores de renderização), para comparar o resto. */
const normalizar = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<link[^>]*>/g, "")
    .replace(/\s(data-dpl-id|data-precedence|nonce|id)="[^"]*"/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ");

test("os 10 casos 'não' e um id mal formado dão 404 com o MESMO HTML, e o público abre", async ({ page, request }) => {
  await limparInformativos();
  const ministerio = await criarMinisterio(`Min ${sufixo}`);
  const ids: Record<string, string> = {};
  const mk = async (c: string, d: Omit<Parameters<typeof criarInformativoDireto>[0], "titulo">) => (ids[c] = await criarInformativoDireto({ ...d, titulo: `Caso ${c} ${sufixo}` }));
  const publico = await mk("P1", { ministerioId: null, publico: true, comImagem: true });
  await mk("R1", { ministerioId: null, publico: true, situacao: "rascunho", comImagem: true });
  await mk("R2", { ministerioId: null, publico: false, situacao: "rascunho" });
  await mk("G1", { ministerioId: null, publico: false, comImagem: true });
  await mk("A1", { ministerioId: null, publico: true, situacao: "arquivado", comImagem: true, publicadoEm: haDias(20) });
  await mk("V1", { ministerioId: null, publico: true, validade: diaEm(-1), comImagem: true, publicadoEm: haDias(20) });
  await mk("X1", { ministerioId: ministerio.id, publico: false, comImagem: true });
  await mk("X2", { ministerioId: ministerio.id, publico: false, situacao: "rascunho" });
  await mk("XA", { ministerioId: ministerio.id, publico: false, situacao: "arquivado", comImagem: true, publicadoEm: haDias(20) });
  await mk("D1", { ministerioId: null, publico: true, comImagem: true });
  await clienteAdmin().from("informativos").delete().eq("id", ids.D1);
  ids.N1 = UUID_INEXISTENTE;
  ids.MAL = "abc";

  // controle positivo: o público abre na mesma execução
  const aberto = await page.goto(`/informativos-publicos/${publico}`);
  expect(aberto?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Caso P1 ${sufixo}`);

  const corpos = new Set<string>();
  for (const codigo of ["R1", "R2", "G1", "A1", "V1", "X1", "X2", "XA", "D1", "N1", "MAL"]) {
    const resposta = await page.goto(`/informativos-publicos/${ids[codigo]}`);
    expect(resposta?.status(), `${codigo}: HTTP`).toBe(404);
    await expect(page.getByRole("heading", { level: 1 }), codigo).toHaveText("Informativo não disponível");
    await expect(page.getByText("Este informativo não está disponível no momento.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver informativos públicos" })).toHaveAttribute("href", "/informativos-publicos");
    corpos.add(normalizar(await page.content()));
  }
  expect(corpos.size, "todos os 'não' têm o mesmo HTML").toBe(1);

  // a imagem de quem não é público: 404 igual, sem cache
  const imagens = new Set<string>();
  for (const codigo of ["R1", "R2", "G1", "A1", "V1", "X1", "X2", "XA", "D1", "N1", "MAL"]) {
    for (const t of ["leitura", "miniatura"]) {
      const r = await request.get(`/informativos-publicos/${ids[codigo]}/imagem?t=${t}`);
      expect(r.status(), `${codigo} ${t}`).toBe(404);
      expect(r.headers()["cache-control"]).toBe("no-store");
      imagens.add(`${r.headers()["content-type"]}|${await r.text()}`);
    }
  }
  expect(imagens.size, "todas as imagens 'não' têm o mesmo corpo").toBe(1);

  // a imagem do público: 200, JPEG, cache de 5 minutos no máximo, sem cookie
  for (const t of ["leitura", "miniatura"]) {
    const r = await request.get(`/informativos-publicos/${publico}/imagem?t=${t}`);
    expect(r.status()).toBe(200);
    expect(r.headers()["content-type"]).toBe("image/jpeg");
    expect(r.headers()["cache-control"]).toBe("public, max-age=60, s-maxage=240");
    expect(r.headers()["x-content-type-options"]).toBe("nosniff");
    expect(r.headers()["set-cookie"]).toBeUndefined();
  }

  // tamanho inválido na imagem de um público: também 404 igual
  const invalido = await request.get(`/informativos-publicos/${publico}/imagem?t=original`);
  expect(invalido.status()).toBe(404);

  await page.goto(`/informativos-publicos/${ids.R1}`);
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});
