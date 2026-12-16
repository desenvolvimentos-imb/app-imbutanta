// Feature 029, o fluxo principal: entrar no app deixa rastro; a administração acha a linha pelo filtro, abre o detalhe e vê quem, quando, onde e a categoria do aparelho.
import { expect, test } from "@playwright/test";
import { entrarCom, entrarPelaTela } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

test("a entrada de uma pessoa aparece para o administrador, com o detalhe", async ({ page, browser }) => {
  // a pessoa comum entra (o login grava a entrada)
  await entrarPelaTela(page, m.atores.PX.email);
  // o administrador consulta
  const ctx = await browser.newContext();
  const adm = await ctx.newPage();
  await entrarCom(adm, m.atores.ADM.email);
  await adm.goto("/historico?acao=entrou");
  const lista = adm.getByTestId("lista-historico");
  await expect(lista).toContainText("entrou no app");
  await lista.getByRole("link").first().click();
  await expect(adm.getByRole("heading", { name: "Detalhe da atividade" })).toBeVisible();
  await expect(adm.getByText("Aparelho")).toBeVisible();
  // um endereço de atividade que não existe responde como uma tela que não existe
  await adm.goto("/historico/999999999");
  await expect(adm.getByText(/could not be found|não foi encontrada/i)).toBeVisible();
  await ctx.close();
});
