// 015: notificações em tela de computador: sem violações, teclado, e a lista e as preferências aproveitam a largura sem esticar o texto.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";
import { focoVisivel, pessoaComNotificacoes, semViolacoes, tabAte } from "./ajuda/notificacoes-acessibilidade";

test("computador: /notificacoes e /conta/notificacoes sem violações, sem rolagem horizontal e com largura de leitura confortável", async ({ page }) => {
  const pessoa = await pessoaComNotificacoes("A11yPc");
  await entrarCom(page, pessoa.email);
  await page.goto("/notificacoes");
  await semViolacoes(page, "/notificacoes (computador)");
  await semRolagemHorizontal(page, "/notificacoes (computador)");
  const larguraLista = await page.locator("main ul").first().evaluate((e) => e.getBoundingClientRect().width);
  expect(larguraLista, "a lista não pode esticar até a borda da tela").toBeLessThanOrEqual(900);
  await page.goto("/conta/notificacoes");
  await semViolacoes(page, "/conta/notificacoes (computador)");
  const larguraPref = await page.locator("main ul").first().evaluate((e) => e.getBoundingClientRect().width);
  expect(larguraPref).toBeLessThanOrEqual(900);
  // As três opções de uma categoria aparecem, uma sob a outra, dentro da largura de leitura.
  const opcoes = page.getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2, name: "Escalas e trocas", exact: true }) }).getByRole("radio");
  await expect(opcoes).toHaveCount(3);
});

test("computador: sino e lista pelo teclado, com foco visível", async ({ page }) => {
  const pessoa = await pessoaComNotificacoes("A11yPcTeclado");
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  await tabAte(page, /^Notificações, 1 não lido/);
  await focoVisivel(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/notificacoes$/);
  await tabAte(page, /Informativo novo/);
  await focoVisivel(page);
});

test("computador: o convite aparece na tela inicial sem violações", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("A11yPcConvite");
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  await expect(page.getByRole("heading", { level: 2, name: "Receba suas notificações na tela do aparelho" })).toBeVisible();
  await semViolacoes(page, "/inicio com o convite (computador)");
});
