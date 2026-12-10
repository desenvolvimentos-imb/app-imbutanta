// T052 (História 3 da 007): a tela "Gerenciar informativos", no celular. Lista por papel, filtros, ações por
// situação, arquivar, voltar a publicar (com validade vencida), excluir com confirmação, e quem NÃO chega
// lá. Só dados fictícios (ADR 0010). A seção "Arquivados" dos leitores é da História 7 (e2e próprio).
import { expect, test, type Locator, type Page } from "@playwright/test";
import { abrirFiltro } from "./ajuda/filtro";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom, sairDoApp } from "./ajuda/login";
import {
  criarInformativoDireto,
  criarMinisterio,
  criarPessoa,
  diaEm,
  haDias,
  limparInformativos,
  vincular,
  type Pessoa,
} from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, lx: Pessoa, ly: Pessoa, px: Pessoa, nm: Pessoa;
let X: { id: string; nome: string }, Y: { id: string; nome: string };

test.beforeAll(async () => {
  adm = await criarPessoa("Adm", sufixo, { administrador: true });
  lx = await criarPessoa("Lx", sufixo);
  ly = await criarPessoa("Ly", sufixo);
  px = await criarPessoa("Px", sufixo);
  nm = await criarPessoa("Nm", sufixo);
  X = await criarMinisterio(`Ministério X ${sufixo}`);
  Y = await criarMinisterio(`Ministério Y ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(ly.id, Y.id, "lider");
  await vincular(px.id, X.id, "participante");
});

test.beforeEach(async () => {
  // os testes partilham o banco: cada um monta a própria massa e a lista (20 por vez) não pode se encher
  await limparInformativos();
});

const item = (page: Page, titulo: string): Locator => page.getByTestId("item-gestao").filter({ hasText: titulo });

async function massa() {
  const t = (c: string) => `${c} ${sufixo}`;
  const ids = {
    G1: await criarInformativoDireto({ ministerioId: null, situacao: "rascunho", titulo: t("Geral rascunho") }),
    G2: await criarInformativoDireto({ ministerioId: null, situacao: "publicado", fixado: true, publico: true, publicadoEm: haDias(2), titulo: t("Geral publicado") }),
    G3: await criarInformativoDireto({ ministerioId: null, situacao: "arquivado", publicadoEm: haDias(20), titulo: t("Geral arquivado") }),
    X1: await criarInformativoDireto({ ministerioId: X.id, situacao: "rascunho", titulo: t("X rascunho") }),
    X2: await criarInformativoDireto({ ministerioId: X.id, situacao: "publicado", publicadoEm: haDias(3), titulo: t("X publicado") }),
    X3: await criarInformativoDireto({ ministerioId: X.id, situacao: "arquivado", publicadoEm: haDias(10), titulo: t("X arquivado") }),
    Y2: await criarInformativoDireto({ ministerioId: Y.id, situacao: "publicado", publicadoEm: haDias(4), titulo: t("Y publicado") }),
  };
  const titulos = {
    G1: t("Geral rascunho"), G2: t("Geral publicado"), G3: t("Geral arquivado"),
    X1: t("X rascunho"), X2: t("X publicado"), X3: t("X arquivado"), Y2: t("Y publicado"),
  };
  return { ids, titulos };
}

test("o administrador vê todos, com escopo, situação, data e os selos Fixado e Público (só nos gerais)", async ({ page }) => {
  const { titulos } = await massa();
  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar");
  await expect(page.getByRole("heading", { level: 1, name: "Gerenciar informativos" })).toBeVisible();
  for (const t of Object.values(titulos)) await expect(item(page, t)).toBeVisible();

  const geralPublicado = item(page, titulos.G2);
  await expect(geralPublicado).toContainText("Publicado");
  await expect(geralPublicado).toContainText("Geral");
  await expect(geralPublicado).toContainText("Fixado");
  await expect(geralPublicado).toContainText("Público");
  await expect(geralPublicado).toContainText(/Publicado em \d{1,2} de \S+ de \d{4}/);
  await expect(item(page, titulos.X2)).toContainText(X.nome);
  await expect(item(page, titulos.X2)).not.toContainText("Público");
  await expect(item(page, titulos.G1)).toContainText("Rascunho");
  await expect(item(page, titulos.G1)).toContainText(/Criado em/);
  await expect(item(page, titulos.G3)).toContainText("Arquivado");
});

test("o líder vê só os informativos dos ministérios que lidera, e a tela não rola para o lado", async ({ page }) => {
  const { titulos } = await massa();
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar");
  await expect(item(page, titulos.X1)).toBeVisible();
  await expect(item(page, titulos.X2)).toBeVisible();
  await expect(item(page, titulos.X3)).toBeVisible();
  for (const c of ["G1", "G2", "G3", "Y2"] as const) await expect(item(page, titulos[c])).toHaveCount(0);
  // o líder não tem o filtro "Gerais" (não gere o geral)
  await expect(page.getByRole("link", { name: "Gerais", exact: true })).toHaveCount(0);
  const rolagem = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(rolagem).toBeLessThanOrEqual(0);
});

test("filtros por escopo e por situação, combinados", async ({ page }) => {
  const { titulos } = await massa();
  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar");

  await abrirFiltro(page, "Filtrar por escopo");
  await page.getByRole("link", { name: "Gerais", exact: true }).click();
  await expect(item(page, titulos.G1)).toBeVisible();
  await expect(item(page, titulos.X1)).toHaveCount(0);

  await abrirFiltro(page, "Filtrar por escopo");
  await page.getByRole("link", { name: X.nome, exact: true }).click();
  await expect(item(page, titulos.X1)).toBeVisible();
  await expect(item(page, titulos.G1)).toHaveCount(0);
  await expect(item(page, titulos.Y2)).toHaveCount(0);

  await page.getByRole("link", { name: "Arquivado", exact: true }).click();
  await expect(item(page, titulos.X3)).toBeVisible();
  await expect(item(page, titulos.X1)).toHaveCount(0);
  await expect(item(page, titulos.X2)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Arquivado", exact: true })).toHaveAttribute("aria-current", "true");

  await page.getByRole("link", { name: "Todas", exact: true }).click();
  await expect(item(page, titulos.X2)).toBeVisible();

  await page.getByRole("link", { name: "Rascunho", exact: true }).click();
  await expect(item(page, titulos.X1)).toBeVisible();
  await expect(item(page, titulos.X2)).toHaveCount(0);
});

test("as ações oferecidas dependem da situação", async ({ page }) => {
  const { titulos } = await massa();
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar");

  const rascunho = item(page, titulos.X1);
  await expect(rascunho.getByRole("link", { name: /^Editar/ })).toBeVisible();
  await expect(rascunho.getByRole("link", { name: /^Visualizar/ })).toBeVisible();
  await expect(rascunho.getByRole("button", { name: /^Publicar/ })).toBeVisible();
  await expect(rascunho.getByRole("button", { name: /^Excluir/ })).toBeVisible();
  await expect(rascunho.getByRole("button", { name: /^Arquivar/ })).toHaveCount(0);

  const publicado = item(page, titulos.X2);
  await expect(publicado.getByRole("link", { name: /^Editar/ })).toBeVisible();
  await expect(publicado.getByRole("link", { name: /^Visualizar/ })).toBeVisible();
  await expect(publicado.getByRole("button", { name: /^Arquivar \S/ })).toBeVisible();
  await expect(publicado.getByRole("button", { name: /^Excluir/ })).toBeVisible();
  await expect(publicado.getByRole("button", { name: /Publicar/ })).toHaveCount(0);

  const arquivado = item(page, titulos.X3);
  await expect(arquivado.getByRole("link", { name: /^Editar/ })).toBeVisible();
  await expect(arquivado.getByRole("link", { name: /^Visualizar/ })).toBeVisible();
  await expect(arquivado.getByRole("button", { name: /^Voltar a publicar/ })).toBeVisible();
  await expect(arquivado.getByRole("button", { name: /^Excluir/ })).toBeVisible();
  await expect(arquivado.getByRole("button", { name: /^Arquivar \S/ })).toHaveCount(0);
});

test("publicar pela lista entrega ao membro; arquivar tira da lista dos leitores e continua legível", async ({ page }) => {
  const { ids, titulos } = await massa();
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar");

  await item(page, titulos.X1).getByRole("button", { name: /^Publicar/ }).click();
  await expect(item(page, titulos.X1)).toContainText("Publicado");

  await item(page, titulos.X2).getByRole("button", { name: /^Arquivar \S/ }).click();
  await expect(item(page, titulos.X2)).toContainText("Arquivado");

  await sairDoApp(page);
  await entrarCom(page, px.email);
  await page.goto("/informativos");
  await expect(page.getByRole("link", { name: new RegExp(titulos.X1) })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(titulos.X2) })).toHaveCount(0);
  // arquivado continua consultável por endereço
  await page.goto(`/informativos/${ids.X2}`);
  await expect(page.getByRole("heading", { level: 1, name: titulos.X2 })).toBeVisible();
});

test("voltar a publicar com validade vencida pede nova validade ou 'Remover a validade'", async ({ page }) => {
  const t1 = `Vencido A ${sufixo}`;
  const t2 = `Vencido B ${sufixo}`;
  await criarInformativoDireto({ ministerioId: X.id, situacao: "publicado", validade: diaEm(-1), publicadoEm: haDias(15), titulo: t1 });
  await criarInformativoDireto({ ministerioId: X.id, situacao: "publicado", validade: diaEm(-1), publicadoEm: haDias(16), titulo: t2 });
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar");

  // publicado no banco, mas vencido: vale como arquivado
  await expect(item(page, t1)).toContainText("Arquivado");
  const a = item(page, t1);
  await expect(a.getByText("A validade já passou")).toBeVisible();

  // sem informar nada: recusado com mensagem
  await a.getByRole("button", { name: /com esta validade/ }).click();
  await expect(a.getByText("Informe a nova validade ou escolha remover a validade.")).toBeVisible();

  // com nova validade: volta a publicar
  await a.getByLabel(/A validade já passou/).fill(diaEm(10));
  await a.getByRole("button", { name: /com esta validade/ }).click();
  await expect(item(page, t1)).toContainText("Publicado");

  // "Remover a validade": volta a publicar sem validade
  const b = item(page, t2);
  await b.getByRole("button", { name: /Remover a validade/ }).click();
  await expect(item(page, t2)).toContainText("Publicado");
  await expect(item(page, t2)).not.toContainText("Validade até");
});

test("excluir pede confirmação definitiva; em publicado sugere arquivar; cancelar não muda; confirmar apaga", async ({ page }) => {
  const { ids, titulos } = await massa();
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar");

  const publicado = item(page, titulos.X2);
  await publicado.getByRole("button", { name: /^Excluir/ }).click();
  await expect(publicado.getByText("Excluir é definitivo e apaga também a imagem.")).toBeVisible();
  await expect(publicado.getByRole("button", { name: /Arquivar em vez de excluir/ })).toBeVisible();
  await publicado.getByRole("button", { name: "Cancelar" }).click();
  await expect(item(page, titulos.X2)).toBeVisible();
  const { data: aindaExiste } = await clienteAdmin().from("informativos").select("id").eq("id", ids.X2);
  expect(aindaExiste).toHaveLength(1);

  // rascunho: confirmação sem a sugestão de arquivar
  const rascunho = item(page, titulos.X1);
  await rascunho.getByRole("button", { name: /^Excluir/ }).click();
  await expect(rascunho.getByRole("button", { name: /Arquivar em vez de excluir/ })).toHaveCount(0);
  await rascunho.getByRole("button", { name: /Confirmar exclusão definitiva/ }).click();
  await expect(page.getByText("Informativo excluído.")).toBeVisible();
  await expect(item(page, titulos.X1)).toHaveCount(0);
  const { data: apagado } = await clienteAdmin().from("informativos").select("id").eq("id", ids.X1);
  expect(apagado).toEqual([]);

  // "Arquivar em vez de excluir" em publicado
  await item(page, titulos.X2).getByRole("button", { name: /^Excluir/ }).click();
  await item(page, titulos.X2).getByRole("button", { name: /Arquivar em vez de excluir/ }).click();
  await expect(item(page, titulos.X2)).toContainText("Arquivado");
  const { data: arquivado } = await clienteAdmin().from("informativos").select("situacao").eq("id", ids.X2).single();
  expect(arquivado?.situacao).toBe("arquivado");
});

test("quem não gere é levado ao início; a ação 'Gerenciar' de Informativos só aparece para administrador e líder", async ({ page }) => {
  const { ids, titulos } = await massa();

  for (const pessoa of [px, nm]) {
    await entrarCom(page, pessoa.email);
    await page.goto("/informativos/gerenciar");
    await expect(page).toHaveURL(/\/inicio$/);
    await page.goto("/informativos/gerenciar/novo");
    await expect(page).toHaveURL(/\/inicio$/);
    await page.goto("/informativos");
    await expect(page.getByRole("link", { name: "Gerenciar", exact: true })).toHaveCount(0);
    await sairDoApp(page);
  }

  // LY lidera Y: entra na gestão, mas não vê nem abre o de X
  await entrarCom(page, ly.email);
  await page.goto("/informativos");
  await expect(page.getByRole("link", { name: "Gerenciar", exact: true })).toBeVisible();
  await page.goto("/informativos/gerenciar");
  await expect(item(page, titulos.Y2)).toBeVisible();
  await expect(item(page, titulos.X2)).toHaveCount(0);
  await page.goto(`/informativos/gerenciar/${ids.X2}`);
  await expect(page.getByRole("heading", { level: 1, name: "Informativo não encontrado" })).toBeVisible();
  await expect(page.getByText(titulos.X2)).toHaveCount(0);
  await sairDoApp(page);

  await entrarCom(page, adm.email);
  await page.goto("/informativos");
  await expect(page.getByRole("link", { name: "Gerenciar", exact: true })).toBeVisible();
});
