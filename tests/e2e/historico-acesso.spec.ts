// Feature 029, quem vê o quê no histórico de atividades: o participante comum não encontra a tela (nem pelo endereço); o líder só vê o ministério que lidera e não baixa
// planilha; o administrador vê tudo e baixa a planilha. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { abrirMenuDaPessoa } from "./ajuda/navegacao";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

test("participante comum: nenhum histórico, nem pelo endereço", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await abrirMenuDaPessoa(page);
  await expect(page.getByRole("link", { name: "Histórico de atividades" })).toHaveCount(0);

  await page.goto("/historico");
  await expect(page.getByText(/could not be found|não foi encontrada/i)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Histórico de atividades" })).toHaveCount(0);
  await page.goto("/historico/1");
  await expect(page.getByText(/could not be found|não foi encontrada/i)).toBeVisible();
  expect((await page.request.get("/historico/planilha")).status()).toBe(404);
});

test("líder de X: vê o histórico só de X e não baixa planilha", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  await abrirMenuDaPessoa(page);
  await expect(page.getByRole("link", { name: "Histórico de atividades" })).toBeVisible();
  await page.goto("/historico");
  await expect(page.getByRole("heading", { name: "Histórico de atividades" })).toBeVisible();
  await expect(page.getByTestId("periodo-coberto")).toContainText("24 meses");
  await expect(page.getByRole("link", { name: /Baixar planilha/ })).toHaveCount(0);
  expect((await page.request.get("/historico/planilha")).status()).toBe(404);
  // O filtro de ministério só oferece o que o líder lidera.
  const opcoes = await page.getByLabel("Ministério").locator("option").allTextContents();
  expect(opcoes).toContain(m.ministerios.X.nome);
  expect(opcoes).not.toContain(m.ministerios.Y.nome);
  expect(opcoes).not.toContain(m.ministerios.Z.nome);
});

test("administrador: vê a lista, filtra, vê o detalhe e baixa a planilha", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/historico");
  await expect(page.getByRole("heading", { name: "Histórico de atividades" })).toBeVisible();
  await expect(page.getByTestId("periodo-coberto")).toContainText(/desde \d{2}\/\d{2}\/\d{4}/);
  await expect(page.getByTestId("lista-historico")).toBeVisible();

  // Acima de 10 000 registros a planilha pede filtro (banco local de teste acumula); sem exagero, o filtro de "entrou" cabe.
  const planilha = await page.request.get("/historico/planilha?acao=entrou");
  expect(planilha.status()).toBe(200);
  expect(planilha.headers()["content-type"]).toContain("text/csv");
  expect(await planilha.text()).toContain("Data e hora (Brasília)");

  // Nenhum resultado: a tela diz isso.
  await page.goto("/historico?texto=zzz-nao-existe-zzz");
  await expect(page.getByText("Nenhuma atividade encontrada")).toBeVisible();

  // O detalhe abre pelo primeiro item da lista.
  await page.goto("/historico");
  await page.getByTestId("lista-historico").getByRole("link").first().click();
  await expect(page.getByRole("heading", { name: "Detalhe da atividade" })).toBeVisible();
  await expect(page.getByText("Quando")).toBeVisible();
});
