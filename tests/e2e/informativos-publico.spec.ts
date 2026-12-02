// T062 (História 5 da 007): a marcação "público", no celular. Só o administrador a vê, só em informativo
// geral; marcar pede confirmação com o aviso de visibilidade; desmarcar não pede. O leitor nunca a vê.
// Só dados fictícios (ADR 0010).
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarInformativoDireto, criarMinisterio, criarPessoa, limparInformativos, vincular, type Pessoa } from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, lx: Pessoa, px: Pessoa;
let X: { id: string; nome: string };

test.beforeAll(async () => {
  adm = await criarPessoa("Adm", sufixo, { administrador: true });
  lx = await criarPessoa("Lx", sufixo);
  px = await criarPessoa("Px", sufixo);
  X = await criarMinisterio(`Ministério X ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(px.id, X.id, "participante");
});

test.beforeEach(async () => {
  await limparInformativos();
});

const URL_EDICAO = /\/informativos\/gerenciar\/[0-9a-f-]{36}\?aviso=/;
const CAIXA = (page: Page) => page.getByLabel("Público (poderá ser visto sem login no futuro)");

async function preencher(page: Page, titulo: string) {
  await page.getByLabel("Título", { exact: true }).fill(titulo);
  await page.getByLabel("Texto", { exact: true }).fill("Texto fictício.");
}

async function publicoNoBanco(titulo: string): Promise<boolean> {
  const { data, error } = await clienteAdmin().from("informativos").select("publico").eq("titulo", titulo).single();
  if (error) throw error;
  return data.publico as boolean;
}

test("o administrador marca como público só no geral, depois de confirmar o aviso de visibilidade", async ({ page }) => {
  const titulo = `Público ${sufixo}`;
  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar/novo");
  await preencher(page, titulo);

  // sem escopo escolhido, e em ministério, a opção não existe; só no geral
  await expect(CAIXA(page)).toHaveCount(0);
  await page.getByLabel("Para quem é").selectOption(X.id);
  await expect(CAIXA(page)).toHaveCount(0);
  await page.getByLabel("Para quem é").selectOption("geral");
  await expect(CAIXA(page)).toBeVisible();

  // Cancelar: nada marcado
  await CAIXA(page).click();
  const aviso = page.getByRole("alertdialog");
  await expect(aviso).toContainText("ficará visível a qualquer pessoa, sem login, quando a página pública existir");
  await expect(aviso).toContainText("dados pessoais");
  await aviso.getByRole("button", { name: "Cancelar" }).click();
  await expect(aviso).toHaveCount(0);
  await expect(CAIXA(page)).not.toBeChecked();

  // Confirmar: marcado, e vai junto no salvar
  await CAIXA(page).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Marcar como público" }).click();
  await expect(CAIXA(page)).toBeChecked();
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.waitForURL(URL_EDICAO);
  expect(await publicoNoBanco(titulo)).toBe(true);

  // a edição mostra a marcação; desmarcar não pede confirmação
  await expect(CAIXA(page)).toBeChecked();
  await CAIXA(page).uncheck();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();
  await expect.poll(() => publicoNoBanco(titulo)).toBe(false);
});

test("trocar o escopo de geral para ministério antes de salvar descarta a marcação", async ({ page }) => {
  const titulo = `Troca ${sufixo}`;
  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar/novo");
  await preencher(page, titulo);
  await page.getByLabel("Para quem é").selectOption("geral");
  await CAIXA(page).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Marcar como público" }).click();
  await page.getByLabel("Para quem é").selectOption(X.id);
  await expect(CAIXA(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.waitForURL(URL_EDICAO);
  expect(await publicoNoBanco(titulo)).toBe(false);
});

test("o líder não vê a opção; o leitor não vê a marcação em informativo público", async ({ page }) => {
  const titulo = `Geral público ${sufixo}`;
  await criarInformativoDireto({ ministerioId: null, publico: true, titulo });

  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar/novo");
  await expect(CAIXA(page)).toHaveCount(0);
  await expect(page.getByText("Público (poderá")).toHaveCount(0);
  await sairDoApp(page);

  await entrarCom(page, px.email);
  await page.goto("/informativos");
  const item = page.getByRole("link", { name: new RegExp(titulo) });
  await expect(item).toBeVisible();
  await expect(item).not.toContainText("Público");
  await item.click();
  await expect(page.getByRole("heading", { level: 1, name: titulo })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Público");
});

test("na gestão, o administrador vê o selo Público no informativo geral marcado", async ({ page }) => {
  const titulo = `Selo público ${sufixo}`;
  await criarInformativoDireto({ ministerioId: null, publico: true, titulo });
  await entrarCom(page, adm.email);
  await page.goto("/informativos/gerenciar");
  await expect(page.getByTestId("item-gestao").filter({ hasText: titulo })).toContainText("Público");
});
