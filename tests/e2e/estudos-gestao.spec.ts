// T053 (História 3 da 010): a tela "Gerenciar estudos", no celular. Lista por papel, estado (ícone + texto), ações por estado,
// filtros combinados, voltar a rascunho / arquivar / desarquivar / excluir (com confirmação), barreiras por endereço direto,
// "Carregar mais" e falha de rede sem mudar o estado do estudo. Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { abrirFiltro } from "./ajuda/filtro";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, criarEstudosEmLote, haDias, limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

const itemDe = (page: Page, titulo: string) => page.getByTestId("item-gestao").filter({ hasText: titulo });
const botao = (page: Page, titulo: string, nome: string) => itemDe(page, titulo).getByRole("button", { name: new RegExp(`^${nome}`) });

test("o administrador vê todos os estudos em qualquer estado, cada um com título, escopo, estado (ícone + texto), data e as ações do estado", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/estudos/gerenciar");
  await expect(page.getByRole("heading", { level: 1, name: "Gerenciar estudos" })).toBeVisible();
  await expect(page.getByTestId("item-gestao")).toHaveCount(10);

  const g1 = itemDe(page, m.titulos.G1);
  await expect(g1).toContainText("Rascunho");
  await expect(g1).toContainText("Da igreja");
  await expect(g1).toContainText("Nunca publicado");
  await expect(g1.locator("svg[aria-hidden='true']").first()).toBeAttached(); // o ícone é decorativo: o texto carrega o sentido
  await expect(itemDe(page, m.titulos.X2)).toContainText(m.ministerios.X.nome);
  await expect(itemDe(page, m.titulos.X2)).toContainText("Publicado");
  await expect(itemDe(page, m.titulos.X2)).toContainText(/Publicado em \d{1,2} de \w+ de \d{4}/);
  await expect(itemDe(page, m.titulos.G3)).toContainText("Arquivado");

  // ações por estado
  const nomes = async (titulo: string) =>
    (await itemDe(page, titulo).getByRole("button").allInnerTexts()).concat(await itemDe(page, titulo).getByRole("link").allInnerTexts()).map((t) => t.trim()).sort();
  expect(await nomes(m.titulos.G1)).toEqual(["Editar", "Excluir", "Publicar"]); // rascunho
  expect(await nomes(m.titulos.G2)).toEqual(["Arquivar", "Editar", "Excluir", "Voltar a rascunho"]); // publicado
  expect(await nomes(m.titulos.G3)).toEqual(["Desarquivar", "Editar", "Excluir"]); // arquivado
});

test("o líder de X e Y vê só os estudos de X e de Y, nunca os da igreja nem de outro ministério", async ({ page }) => {
  await entrarCom(page, m.atores.LXY.email);
  await page.goto("/estudos/gerenciar");
  for (const c of ["X1", "X2", "X3", "Y1", "Y2"] as const) await expect(itemDe(page, m.titulos[c]), c).toBeVisible();
  for (const c of ["G1", "G2", "G3", "Z1", "Z3"] as const) await expect(page.getByText(m.titulos[c]), c).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Filtrar por escopo" }).getByRole("link", { name: "Da igreja" })).toHaveCount(0);
});

test("os filtros de escopo e de estado se combinam", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/estudos/gerenciar");
  const escopo = () => abrirFiltro(page, "Filtrar por escopo");
  const estado = page.getByRole("navigation", { name: "Filtrar por situação" });
  await (await escopo()).getByRole("link", { name: m.ministerios.X.nome, exact: true }).click();
  await expect(page.getByTestId("item-gestao")).toHaveCount(3);
  await estado.getByRole("link", { name: "Rascunho" }).click();
  await expect(page).toHaveURL(/escopo=.*situacao=rascunho|situacao=rascunho.*escopo=/);
  await expect(page.getByTestId("item-gestao")).toHaveCount(1);
  await expect(itemDe(page, m.titulos.X1)).toBeVisible();
  await (await escopo()).getByRole("link", { name: "Da igreja" }).click();
  await expect(page.getByTestId("item-gestao")).toHaveCount(1);
  await expect(itemDe(page, m.titulos.G1)).toBeVisible();
  await estado.getByRole("link", { name: "Publicado" }).click();
  await expect(itemDe(page, m.titulos.G2)).toBeVisible();
  await expect(page.getByTestId("item-gestao")).toHaveCount(1);
});

test("Voltar a rascunho tira o estudo da lista dos leitores; Arquivar o move para Arquivados; Desarquivar o devolve mantendo a data", async ({ page }) => {
  const titulo = `Ciclo ${m.sufixo}`;
  const { id } = await criarEstudoDireto({ escopo: m.ministerios.X.id, titulo, estado: "publicado", publicadoEm: haDias(3) });
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/estudos/gerenciar");
  const dataAntes = (await itemDe(page, titulo).innerText()).match(/Publicado em [^\n·]+/)?.[0];
  expect(dataAntes).toBeTruthy();

  await botao(page, titulo, "Voltar a rascunho").click();
  await expect(page.getByText("O estudo voltou a ser rascunho", { exact: false })).toBeVisible();
  await expect(itemDe(page, titulo)).toContainText("Rascunho");

  // o leitor não vê mais
  const leitor = await page.context().browser()!.newContext({ ...(test.info().project.use as object) });
  const pl = await leitor.newPage();
  await entrarCom(pl, m.atores.PX.email);
  await pl.goto("/estudos");
  await expect(pl.getByText(titulo)).toHaveCount(0);

  await botao(page, titulo, "Publicar").click();
  await expect(itemDe(page, titulo)).toContainText("Publicado");
  await pl.goto("/estudos");
  await expect(pl.getByText(titulo)).toBeVisible();

  await botao(page, titulo, "Arquivar").click();
  await expect(page.getByText("Estudo arquivado.", { exact: false })).toBeVisible();
  await expect(itemDe(page, titulo)).toContainText("Arquivado");
  await pl.goto("/estudos");
  await expect(pl.getByText(titulo)).toHaveCount(0);
  // arquivado continua consultável (a seção "Arquivados" e seu teste são da história 6)
  await pl.goto(`/estudos/${id}`);
  await expect(pl.getByRole("heading", { level: 1, name: titulo })).toBeVisible();

  await botao(page, titulo, "Desarquivar").click();
  await expect(itemDe(page, titulo)).toContainText("Publicado");
  const dataDepois = (await itemDe(page, titulo).innerText()).match(/Publicado em [^\n·]+/)?.[0];
  expect(dataDepois?.trim()).toBe(dataAntes?.trim()); // a data da primeira publicação não muda
  await pl.goto("/estudos");
  await expect(pl.getByText(titulo)).toBeVisible();
  await leitor.close();
});

test("Excluir pede confirmação dizendo que não pode ser desfeito, sugere arquivar se publicado, e depois o endereço e as imagens somem", async ({ page }) => {
  const titulo = `Exclusão ${m.sufixo}`;
  const { id, capaId } = await criarEstudoDireto({ escopo: m.ministerios.X.id, titulo, estado: "publicado", capa: "Capa da exclusão" });
  expect(capaId).toBeTruthy();
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/estudos/gerenciar");

  await botao(page, titulo, "Excluir").click();
  const confirmacao = page.getByRole("group", { name: new RegExp(`Confirmar exclusão de ${titulo}`) });
  await expect(confirmacao).toContainText("Não dá para desfazer");
  await expect(confirmacao).toContainText("arquive");
  await expect(confirmacao.getByRole("button", { name: "Arquivar em vez de excluir" })).toBeVisible();

  // cancelar não muda nada
  await confirmacao.getByRole("button", { name: "Cancelar" }).click();
  await expect(confirmacao).toBeHidden();
  await expect(itemDe(page, titulo)).toContainText("Publicado");
  expect((await page.request.get(`/estudos/${id}/imagem/${capaId}`)).status()).toBe(200);

  await botao(page, titulo, "Excluir").click();
  await page.getByRole("group", { name: new RegExp(`Confirmar exclusão de ${titulo}`) }).getByRole("button", { name: "Confirmar exclusão definitiva" }).click();
  await expect(page.getByText("Estudo excluído.", { exact: true })).toBeVisible();
  await expect(page.getByText(titulo)).toHaveCount(0);
  await page.goto(`/estudos/${id}`);
  await expect(page.getByText("Estudo não disponível. Ele pode ter sido retirado ou você pode não ter acesso.")).toBeVisible();
  expect((await page.request.get(`/estudos/${id}/imagem/${capaId}`)).status()).toBe(404);
});

test("líder de X, por endereço direto, não abre estudo geral nem de outro ministério; membro comum é levado ao início", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  for (const c of ["G2", "Y2", "Y1"] as const) {
    await page.goto(`/estudos/gerenciar/${m.estudos[c]}`);
    await expect(page.getByText("Estudo não disponível. Ele pode ter sido retirado ou você pode não ter acesso.")).toBeVisible();
    await page.goto(`/estudos/gerenciar/${m.estudos[c]}/visualizar`);
    await expect(page.getByText("Estudo não disponível. Ele pode ter sido retirado ou você pode não ter acesso.")).toBeVisible();
  }
  await page.goto(`/estudos/gerenciar/${m.estudos.X1}`);
  await expect(page.getByRole("heading", { level: 1, name: "Editar estudo" })).toBeVisible();

  const outro = await page.context().browser()!.newContext({ ...(test.info().project.use as object) });
  const po = await outro.newPage();
  await entrarCom(po, m.atores.PX.email);
  await po.goto("/estudos/gerenciar");
  await expect(po).toHaveURL(/\/inicio/);
  await po.goto("/estudos/gerenciar/novo");
  await expect(po).toHaveURL(/\/inicio/);
  await outro.close();
});

test("lista longa: 10 por vez e Carregar mais", async ({ page }) => {
  await criarEstudosEmLote(12, `Lote ${m.sufixo}`, { escopo: m.ministerios.X.id });
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/estudos/gerenciar");
  await expect(page.getByTestId("item-gestao")).toHaveCount(10);
  await page.getByRole("link", { name: "Carregar mais" }).click();
  await expect(page).toHaveURL(/limite=20/);
  expect(await page.getByTestId("item-gestao").count()).toBeGreaterThan(10);
});

test("falha de rede em publicar, arquivar e excluir: mensagem em português e o estado do estudo não muda", async ({ page }) => {
  const rascunho = `Rede rascunho ${m.sufixo}`;
  const publicado = `Rede publicado ${m.sufixo}`;
  await criarEstudoDireto({ escopo: m.ministerios.X.id, titulo: rascunho, estado: "rascunho" });
  await criarEstudoDireto({ escopo: m.ministerios.X.id, titulo: publicado, estado: "publicado" });
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/estudos/gerenciar");
  await page.route(/\/estudos\/gerenciar/, async (rota) => {
    if (rota.request().method() === "POST") await rota.abort("internetdisconnected");
    else await rota.continue();
  });
  const semConexao = (p: Page, escopo: string) => expect(itemDe(p, escopo).getByRole("alert")).toContainText("Sem conexão");

  await botao(page, rascunho, "Publicar").click();
  await semConexao(page, rascunho);
  await expect(itemDe(page, rascunho)).toContainText("Rascunho");

  await botao(page, publicado, "Arquivar").click();
  await semConexao(page, publicado);
  await expect(itemDe(page, publicado)).toContainText("Publicado");

  await botao(page, publicado, "Excluir").click();
  await itemDe(page, publicado).getByRole("button", { name: "Confirmar exclusão definitiva" }).click();
  await semConexao(page, publicado);
  await expect(itemDe(page, publicado)).toBeVisible();
});
