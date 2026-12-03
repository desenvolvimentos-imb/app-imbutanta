// T048 (História 5 da 008): a prévia do link, lida como um aplicativo de mensagem a lê: o HTML recebido, SEM
// executar JavaScript. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { criarInformativoDireto, criarMinisterio, haDias, limparInformativos } from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-6);

const meta = (html: string, chave: string): string | null => {
  const m = html.match(new RegExp(`<meta[^>]*(?:property|name)="${chave}"[^>]*content="([^"]*)"`, "i")) ??
    html.match(new RegExp(`<meta[^>]*content="([^"]*)"[^>]*(?:property|name)="${chave}"`, "i"));
  return m ? m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'") : null;
};
const titulo = (html: string) => html.match(/<title>([^<]*)<\/title>/)?.[1] ?? null;

test.beforeEach(async () => {
  await limparInformativos();
});

test("público com imagem: título, trecho sem formatação, imagem absoluta com descrição e cartão grande", async ({ request }) => {
  const id = await criarInformativoDireto({
    ministerioId: null,
    titulo: `Culto de gala ${sufixo}`,
    publico: true,
    publicadoEm: haDias(2),
    texto: "Venha ao **culto de gala** no sábado.\n\n- traga um amigo\n- chegue cedo\n\nMais em https://exemplo.org/gala.",
    comImagem: true,
    imagemAlt: "Cartaz fictício da gala",
  });
  const html = await (await request.get(`/informativos-publicos/${id}`)).text();

  expect(titulo(html)).toContain(`Culto de gala ${sufixo}`);
  expect(meta(html, "og:title")).toBe(`Culto de gala ${sufixo}`);
  const descricao = meta(html, "og:description") ?? "";
  expect(descricao).toContain("culto de gala");
  expect(descricao).not.toMatch(/\*\*|^- |<|>/m);
  expect(descricao.length).toBeLessThanOrEqual(161);
  expect(meta(html, "og:image")).toMatch(new RegExp(`^http://localhost:3000/informativos-publicos/${id}/imagem\\?t=leitura&v=`));
  expect(meta(html, "og:image:alt")).toBe("Cartaz fictício da gala");
  expect(meta(html, "twitter:card")).toBe("summary_large_image");
  expect(meta(html, "og:type")).toBe("article");
  expect(meta(html, "og:site_name")).toBe("IM Butantã");
  expect(meta(html, "og:locale")).toBe("pt_BR");
  expect(meta(html, "og:url")).toBe(`http://localhost:3000/informativos-publicos/${id}`);
  expect(meta(html, "robots") ?? "").not.toContain("noindex");

  // a imagem referenciada abre
  const imagem = await request.get((meta(html, "og:image") ?? "").replace("http://localhost:3000", ""));
  expect(imagem.status()).toBe(200);
  expect(imagem.headers()["content-type"]).toBe("image/jpeg");

  // nada de autor, ministério ou membro
  for (const campo of ["article:author", "author"]) expect(meta(html, campo)).toBeNull();
});

test("público sem imagem: cartão pequeno e nenhuma og:image", async ({ request }) => {
  const id = await criarInformativoDireto({ ministerioId: null, titulo: `Sem imagem ${sufixo}`, publico: true });
  const html = await (await request.get(`/informativos-publicos/${id}`)).text();
  expect(meta(html, "twitter:card")).toBe("summary");
  expect(meta(html, "og:image")).toBeNull();
  expect(meta(html, "twitter:image")).toBeNull();
});

test("não público (os 10 'não' e id mal formado): prévia genérica, noindex e nada do informativo", async ({ request }) => {
  const ministerio = await criarMinisterio(`Min ${sufixo}`);
  const segredo = `SEGREDO${sufixo}`;
  const mk = (c: string, d: Omit<Parameters<typeof criarInformativoDireto>[0], "titulo" | "texto">) =>
    criarInformativoDireto({ ...d, titulo: `${segredo} ${c}`, texto: `Texto confidencial ${segredo}` });
  const ids = [
    await mk("R1", { ministerioId: null, publico: true, situacao: "rascunho", comImagem: true }),
    await mk("R2", { ministerioId: null, publico: false, situacao: "rascunho" }),
    await mk("G1", { ministerioId: null, publico: false, comImagem: true }),
    await mk("A1", { ministerioId: null, publico: true, situacao: "arquivado", comImagem: true, publicadoEm: haDias(10) }),
    await mk("V1", { ministerioId: null, publico: true, validade: "2020-01-01", comImagem: true, publicadoEm: haDias(10) }),
    await mk("X1", { ministerioId: ministerio.id, publico: false, comImagem: true }),
    await mk("X2", { ministerioId: ministerio.id, publico: false, situacao: "rascunho" }),
    await mk("XA", { ministerioId: ministerio.id, publico: false, situacao: "arquivado", comImagem: true, publicadoEm: haDias(10) }),
    "00000000-0000-0000-0000-00000000f0f0",
    "abc",
  ];
  for (const id of ids) {
    const resposta = await request.get(`/informativos-publicos/${id}`);
    expect(resposta.status(), id).toBe(404);
    const html = await resposta.text();
    expect(titulo(html), id).toContain("Informativo não disponível");
    expect(meta(html, "og:description"), id).toBeNull();
    expect(meta(html, "og:image"), id).toBeNull();
    expect(meta(html, "robots"), id).toContain("noindex");
    expect(html, `${id} não vaza o conteúdo`).not.toContain(segredo);
  }
});

test("a lista tem a própria prévia", async ({ request }) => {
  const html = await (await request.get("/informativos-publicos")).text();
  expect(titulo(html)).toContain("Informativos");
  expect(meta(html, "og:title")).toBe("Informativos");
  expect(meta(html, "og:description")).toBe("Avisos e comunicados da Igreja Metodista no Butantã.");
  expect(meta(html, "og:site_name")).toBe("IM Butantã");
});

test("a base absoluta acompanha os cabeçalhos da requisição (domínio publicado)", async ({ request }) => {
  const id = await criarInformativoDireto({ ministerioId: null, titulo: `Base ${sufixo}`, publico: true, comImagem: true });
  const html = await (
    await request.get(`/informativos-publicos/${id}`, { headers: { "x-forwarded-host": "igreja.exemplo.org", "x-forwarded-proto": "https" } })
  ).text();
  expect(meta(html, "og:image")).toMatch(/^https:\/\/igreja\.exemplo\.org\/informativos-publicos\//);
  expect(meta(html, "og:url")).toBe(`https://igreja.exemplo.org/informativos-publicos/${id}`);
});
