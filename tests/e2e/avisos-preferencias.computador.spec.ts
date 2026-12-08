// 015: "Preferências de avisos" no computador: coluna de leitura confortável, sem rolagem horizontal, acessível e utilizável pelo teclado.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { semRolagemHorizontal } from "./ajuda/navegacao";

test("preferências de avisos no computador: sem rolagem horizontal, sem violações e com a trilha de volta", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto("/conta/avisos");
  await expect(page.getByRole("heading", { level: 1, name: "Preferências de avisos" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Gestão", exact: true })).toBeVisible();
  await semRolagemHorizontal(page, "/conta/avisos (computador)");
  const largura = await page.getByRole("heading", { level: 1 }).evaluate((el) => el.parentElement!.getBoundingClientRect().width);
  expect(largura).toBeLessThanOrEqual(44 * 16 + 1);
  await expect(page.getByRole("navigation", { name: "Trilha" })).toBeVisible();
  const violacoes = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violacoes, JSON.stringify(violacoes.map((v) => v.id))).toEqual([]);
});

test("avisos no computador: lista em coluna de leitura, sem rolagem horizontal e sem violações", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/avisos");
  await expect(page.getByRole("heading", { level: 1, name: "Avisos" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Avisos/ })).toBeVisible();
  await semRolagemHorizontal(page, "/avisos (computador)");
  const violacoes = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violacoes, JSON.stringify(violacoes.map((v) => v.id))).toEqual([]);
});
