// 015: avisos em tela de computador: sem violações, teclado, e a lista e as preferências aproveitam a largura sem esticar o texto.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";
import { focoVisivel, pessoaComAvisos, semViolacoes, tabAte } from "./ajuda/avisos-acessibilidade";

test("computador: /avisos e /conta/avisos sem violações, sem rolagem horizontal e com largura de leitura confortável", async ({ page }) => {
  const pessoa = await pessoaComAvisos("A11yPc");
  await entrarCom(page, pessoa.email);
  await page.goto("/avisos");
  await semViolacoes(page, "/avisos (computador)");
  await semRolagemHorizontal(page, "/avisos (computador)");
  const larguraLista = await page.locator("main ul").first().evaluate((e) => e.getBoundingClientRect().width);
  expect(larguraLista, "a lista não pode esticar até a borda da tela").toBeLessThanOrEqual(900);
  await page.goto("/conta/avisos");
  await semViolacoes(page, "/conta/avisos (computador)");
  const larguraPref = await page.locator("main ul").first().evaluate((e) => e.getBoundingClientRect().width);
  expect(larguraPref).toBeLessThanOrEqual(900);
  // As duas chaves de uma categoria ficam lado a lado.
  const chaves = page.getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2, name: "Escalas e trocas", exact: true }) }).getByRole("switch");
  const [a, b] = [await chaves.nth(0).boundingBox(), await chaves.nth(1).boundingBox()];
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(8);
});

test("computador: sino e lista pelo teclado, com foco visível", async ({ page }) => {
  const pessoa = await pessoaComAvisos("A11yPcTeclado");
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  await tabAte(page, /^Avisos, 1 não lido/);
  await focoVisivel(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/avisos$/);
  await tabAte(page, /Informativo novo/);
  await focoVisivel(page);
});

test("computador: o convite aparece na tela inicial sem violações", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("A11yPcConvite");
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  await expect(page.getByRole("heading", { level: 2, name: "Receba seus avisos na tela do aparelho" })).toBeVisible();
  await semViolacoes(page, "/inicio com o convite (computador)");
});
