// T023 (História 1 da 010): o acesso por ENDEREÇO DIRETO, no navegador, por pessoa (matriz §3). Quem não pode ler vê a
// MESMA tela de um estudo que não existe (texto e estrutura idênticos), e a rota da imagem responde 404 com corpo e
// cabeçalhos idênticos (E21). A conta pendente é levada à tela de "aguardando aprovação"; o visitante, à entrada.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import {
  CODIGOS_DE_ESTUDO,
  COM_IMAGEM_ESTUDO,
  criarEstudoDireto,
  limparEstudos,
  montarMatrizEstudos,
  QUEM_LE_ESTUDO,
  type CodigoDeEstudo,
  type MatrizEstudos,
  type SiglaDoAtorEstudo,
} from "./ajuda/estudos";

let m: MatrizEstudos;
const ATORES: SiglaDoAtorEstudo[] = ["ADM", "LX", "PX", "LY", "EXP", "NM"];
// Publicado de ministério, rascunho de ministério, rascunho geral e estudo de outro ministério.
const PEDIDOS: CodigoDeEstudo[] = ["X2", "X1", "G1", "Y2"];
const ID_INEXISTENTE = "00000000-0000-4000-8000-000000000000";

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

async function estruturaDaTela(page: Page) {
  // Texto e estrutura: o HTML do <main> sem os atributos que variam (identificadores).
  return page.locator("main").evaluate((el) => el.innerHTML.replace(/\b(id|for|aria-labelledby)="[^"]*"/g, ""));
}

/** A imagem de um estudo da matriz (capa ou a primeira de bloco), ou `undefined` se não tem. */
const imagemDe = (codigo: CodigoDeEstudo) => m.capas[codigo] ?? m.imagens[codigo]?.[0];

for (const sigla of ATORES) {
  test(`${sigla}: estudo por endereço direto e rota da imagem seguem a matriz`, async ({ page }) => {
    await entrarCom(page, m.atores[sigla].email);

    // A tela de "não disponível" de referência: um id que não existe em lugar nenhum.
    await page.goto(`/estudos/${ID_INEXISTENTE}`);
    await expect(page.getByRole("heading", { level: 1, name: "Estudo não disponível" })).toBeVisible();
    const referencia = await estruturaDaTela(page);

    for (const codigo of PEDIDOS) {
      const pode = QUEM_LE_ESTUDO[codigo].includes(sigla);
      await page.goto(`/estudos/${m.estudos[codigo]}`);
      if (pode) {
        await expect(page.getByRole("heading", { level: 1, name: m.titulos[codigo] }), `${sigla} lê ${codigo}`).toBeVisible();
      } else {
        await expect(page.getByRole("heading", { level: 1, name: "Estudo não disponível" }), `${sigla} não lê ${codigo}`).toBeVisible();
        // Mesma tela, palavra por palavra e elemento por elemento: nada revela que o estudo existe.
        expect(await estruturaDaTela(page), `${sigla}: tela de ${codigo} igual à de id inexistente`).toBe(referencia);
        await expect(page.getByText(m.titulos[codigo])).toHaveCount(0);
      }

      const imagem = imagemDe(codigo);
      if (!imagem) continue;
      const resposta = await page.request.get(`/estudos/${m.estudos[codigo]}/imagem/${imagem}?t=leitura`);
      if (pode) {
        expect(resposta.status(), `${sigla} imagem de ${codigo}`).toBe(200);
        expect(resposta.headers()["content-type"]).toBe("image/jpeg");
        expect(resposta.headers()["cache-control"]).toBe("private, max-age=31536000, immutable");
        expect(resposta.headers()["x-content-type-options"]).toBe("nosniff");
        expect((await resposta.body()).subarray(0, 3).toString("hex")).toBe("ffd8ff");
      } else {
        expect(resposta.status(), `${sigla} imagem de ${codigo} (sem acesso)`).toBe(404);
      }
    }
  });
}

test("E21: a rota da imagem dá o MESMO 404 (corpo e cabeçalhos) para quem não pode ler, estudo inexistente e id mal formado", async ({ page }) => {
  await entrarCom(page, m.atores.NM.email);
  const imagem = imagemDe("X2")!;
  const proibida = await page.request.get(`/estudos/${m.estudos.X2}/imagem/${imagem}?t=leitura`);
  const inexistente = await page.request.get(`/estudos/${ID_INEXISTENTE}/imagem/${ID_INEXISTENTE}?t=leitura`);
  const malFormado = await page.request.get(`/estudos/abc/imagem/${imagem}?t=leitura`);
  const tamanhoInvalido = await page.request.get(`/estudos/${m.estudos.G2}/imagem/${m.capas.G2}?t=original`);
  const outroEstudo = await page.request.get(`/estudos/${m.estudos.G2}/imagem/${imagem}?t=leitura`);
  const referencia = { status: proibida.status(), corpo: await proibida.text(), cabecalhos: proibida.headers() };
  for (const r of [inexistente, malFormado, tamanhoInvalido, outroEstudo]) {
    expect(r.status()).toBe(404);
    expect(await r.text()).toBe(referencia.corpo);
    expect(r.headers()["content-type"]).toBe(referencia.cabecalhos["content-type"]);
    expect(r.headers()["cache-control"]).toBe(referencia.cabecalhos["cache-control"]);
  }
  expect(referencia.status).toBe(404);
  // Controle positivo: a mesma pessoa lê a capa de um estudo geral.
  const permitida = await page.request.get(`/estudos/${m.estudos.G2}/imagem/${m.capas.G2}?t=miniatura`);
  expect(permitida.status()).toBe(200);
});

test("PEN (conta pendente, com login válido) é levado à tela de aguardando aprovação e a imagem dá 404", async ({ page }) => {
  await entrarCom(page, m.atores.PEN.email);
  await page.goto(`/estudos/${m.estudos.G2}`);
  await expect(page).toHaveURL(/\/aguardando-aprovacao/);
  await page.goto("/estudos");
  await expect(page).toHaveURL(/\/aguardando-aprovacao/);
  const imagem = await page.request.get(`/estudos/${m.estudos.G2}/imagem/${m.capas.G2}?t=leitura`);
  expect(imagem.status()).toBe(404);
});

test("o visitante sem login é levado a entrar (lista, estudo e imagem) e a página pública não lista nem linka estudos", async ({ page }) => {
  for (const rota of ["/estudos", `/estudos/${m.estudos.G2}`]) {
    await page.goto(rota);
    await expect(page).toHaveURL(/\/entrar/);
  }
  const imagem = await page.request.get(`/estudos/${m.estudos.G2}/imagem/${m.capas.G2}?t=leitura`, { maxRedirects: 0 });
  expect([307, 404]).toContain(imagem.status());
  expect(imagem.headers()["content-type"] ?? "").not.toContain("image/");

  await page.goto("/informativos-publicos");
  await expect(page.getByRole("link", { name: /estudo/i })).toHaveCount(0);
  await expect(page.locator('a[href*="/estudos"]')).toHaveCount(0);
  expect(await page.locator("body").innerText()).not.toContain(m.titulos.G2);
});

test("estudo excluído enquanto a pessoa lê dá 'Estudo não disponível' ao atualizar a página", async ({ page }) => {
  const { id } = await criarEstudoDireto({ escopo: null, titulo: `Efêmero ${m.sufixo}` });
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${id}`);
  await expect(page.getByRole("heading", { level: 1, name: `Efêmero ${m.sufixo}` })).toBeVisible();
  await clienteAdmin().from("estudos").delete().eq("id", id);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Estudo não disponível" })).toBeVisible();
});

test("sanidade da massa: todo recurso tem quem lê e quem não lê (controle positivo)", () => {
  for (const codigo of CODIGOS_DE_ESTUDO) {
    expect(QUEM_LE_ESTUDO[codigo].length, codigo).toBeGreaterThan(0);
    expect(QUEM_LE_ESTUDO[codigo].length, codigo).toBeLessThan(12);
  }
  for (const codigo of COM_IMAGEM_ESTUDO) expect(imagemDe(codigo), `${codigo} tem imagem`).toBeTruthy();
});
