// 015: "Preferências de notificações" no computador: coluna de leitura confortável, sem rolagem horizontal, acessível e utilizável pelo teclado.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { semRolagemHorizontal } from "./ajuda/navegacao";

test("preferências de notificações no computador: sem rolagem horizontal, sem violações e com a trilha de volta", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto("/conta/notificacoes");
  await expect(page.getByRole("heading", { level: 1, name: "Preferências de notificações" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Gestão", exact: true })).toBeVisible();
  await semRolagemHorizontal(page, "/conta/notificacoes (computador)");
  const largura = await page.getByRole("heading", { level: 1 }).evaluate((el) => el.parentElement!.getBoundingClientRect().width);
  expect(largura).toBeLessThanOrEqual(44 * 16 + 1);
  await expect(page.getByRole("navigation", { name: "Trilha" })).toBeVisible();
  const violacoes = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violacoes, JSON.stringify(violacoes.map((v) => v.id))).toEqual([]);
});

test("notificações no computador: lista em coluna de leitura, sem rolagem horizontal e sem violações", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/notificacoes");
  await expect(page.getByRole("heading", { level: 1, name: "Notificações" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Notificações/ })).toBeVisible();
  await semRolagemHorizontal(page, "/notificacoes (computador)");
  const violacoes = (await new AxeBuilder({ page }).analyze()).violations;
  expect(violacoes, JSON.stringify(violacoes.map((v) => v.id))).toEqual([]);
});
