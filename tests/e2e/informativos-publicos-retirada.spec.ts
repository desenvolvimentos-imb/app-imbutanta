// T045 (História 4 da 008): TODA forma de deixar de ser público tira o informativo da lista, do link e da imagem,
// IMEDIATAMENTE no servidor (o único cache é o da imagem na rede de distribuição, de 5 minutos no máximo, que não
// existe no computador local). A administradora age pela tela; o visitante é um contexto SEM sessão. Só dados fictícios.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarInformativoDireto, criarPessoa, diaEm, haDias, limparInformativos, type Pessoa } from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa;

test.beforeAll(async () => {
  adm = await criarPessoa("Adm", sufixo, { administrador: true });
});

test.beforeEach(async () => {
  await limparInformativos();
});

async function visitante(browser: Browser) {
  const contexto = await browser.newContext();
  return { contexto, pagina: await contexto.newPage() };
}

/** Confere lista, link e imagem do ponto de vista do visitante. */
async function conferir(pagina: Page, id: string, titulo: string, aparece: boolean, rotulo: string) {
  await pagina.goto("/informativos-publicos");
  await expect(pagina.getByRole("link", { name: new RegExp(titulo) }), `${rotulo}: lista`).toHaveCount(aparece ? 1 : 0);
  const link = await pagina.goto(`/informativos-publicos/${id}`);
  expect(link?.status(), `${rotulo}: link`).toBe(aparece ? 200 : 404);
  if (!aparece) await expect(pagina.getByRole("heading", { level: 1 })).toHaveText("Informativo não disponível");
  const imagem = await pagina.request.get(`/informativos-publicos/${id}/imagem?t=leitura`);
  expect(imagem.status(), `${rotulo}: imagem`).toBe(aparece ? 200 : 404);
  if (!aparece) expect(imagem.headers()["cache-control"]).toBe("no-store");
}

test("desmarcar 'público' pela tela retira na hora", async ({ page, browser }) => {
  const titulo = `Desmarcar ${sufixo}`;
  const id = await criarInformativoDireto({ ministerioId: null, titulo, publico: true, comImagem: true });
  const { contexto, pagina } = await visitante(browser);
  await conferir(pagina, id, titulo, true, "antes");

  await entrarCom(page, adm.email);
  await page.goto(`/informativos/gerenciar/${id}`);
  await page.getByLabel("Público (visível na internet, sem login)").uncheck();
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();

  await conferir(pagina, id, titulo, false, "depois de desmarcar");
  await contexto.close();
});

test("arquivar pela tela retira na hora; voltar a publicar traz de volta NO MESMO LINK", async ({ page, browser }) => {
  const titulo = `Arquivar ${sufixo}`;
  const id = await criarInformativoDireto({ ministerioId: null, titulo, publico: true, comImagem: true });
  const { contexto, pagina } = await visitante(browser);
  await conferir(pagina, id, titulo, true, "antes");

  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar");
  const item = page.getByTestId("item-gestao").filter({ hasText: titulo });
  await item.getByRole("button", { name: `Arquivar ${titulo}` }).click();
  await expect(item.getByRole("button", { name: /^Voltar a publicar/ })).toBeVisible();
  await conferir(pagina, id, titulo, false, "depois de arquivar");

  await item.getByRole("button", { name: /^Voltar a publicar/ }).click();
  await expect(item.getByRole("button", { name: `Arquivar ${titulo}` })).toBeVisible();
  await conferir(pagina, id, titulo, true, "depois de voltar a publicar (mesmo link)");
  await contexto.close();
});

test("validade vencida retira (sem tarefa agendada)", async ({ browser }) => {
  const titulo = `Vencido ${sufixo}`;
  const id = await criarInformativoDireto({ ministerioId: null, titulo, publico: true, comImagem: true, validade: diaEm(-1), publicadoEm: haDias(10) });
  const { contexto, pagina } = await visitante(browser);
  await conferir(pagina, id, titulo, false, "validade de ontem");

  // com a validade de hoje, ainda vale (até o fim do dia)
  await clienteAdmin().from("informativos").update({ validade: diaEm(0) }).eq("id", id);
  await conferir(pagina, id, titulo, true, "validade de hoje");
  await contexto.close();
});

test("excluir pela tela retira na hora, inclusive a imagem", async ({ page, browser }) => {
  const titulo = `Excluir ${sufixo}`;
  const id = await criarInformativoDireto({ ministerioId: null, titulo, publico: true, comImagem: true });
  const { contexto, pagina } = await visitante(browser);
  await conferir(pagina, id, titulo, true, "antes");

  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar");
  const item = page.getByTestId("item-gestao").filter({ hasText: titulo });
  await item.getByRole("button", { name: `Excluir ${titulo}` }).click();
  await item.getByRole("button", { name: `Confirmar exclusão definitiva de ${titulo}` }).click();
  await expect(page.getByText("Informativo excluído.")).toBeVisible();

  await conferir(pagina, id, titulo, false, "depois de excluir");
  await contexto.close();
});

test("voltar a rascunho (forçado no banco) retira na hora", async ({ browser }) => {
  const titulo = `Rascunho forçado ${sufixo}`;
  const id = await criarInformativoDireto({ ministerioId: null, titulo, publico: true, comImagem: true });
  const { contexto, pagina } = await visitante(browser);
  await conferir(pagina, id, titulo, true, "antes");

  await clienteAdmin().from("informativos").update({ situacao: "rascunho", publicado_em: null }).eq("id", id);
  await conferir(pagina, id, titulo, false, "depois de voltar a rascunho");
  await contexto.close();
});

test("quem estava com o informativo aberto, ao atualizar depois da retirada, vê 'não disponível'", async ({ browser }) => {
  const titulo = `Aberto ${sufixo}`;
  const id = await criarInformativoDireto({ ministerioId: null, titulo, publico: true });
  const { contexto, pagina } = await visitante(browser);
  await pagina.goto(`/informativos-publicos/${id}`);
  await expect(pagina.getByRole("heading", { level: 1 })).toHaveText(titulo);

  await clienteAdmin().from("informativos").update({ publico: false }).eq("id", id);
  await pagina.reload();
  await expect(pagina.getByRole("heading", { level: 1 })).toHaveText("Informativo não disponível");
  await contexto.close();
});
