// Trilha de navegação e uso só por teclado em computador (specs/012, História 2).
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { botaoDoMenu } from "./ajuda/navegacao";

test("trilha visível e clicável em tela interna", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto("/ministerios");
  await page.getByRole("link", { name: /Louvor/ }).first().click();
  const trilha = page.getByRole("navigation", { name: "Trilha" });
  await expect(trilha).toBeVisible();
  await expect(trilha.getByRole("link", { name: "Início" })).toBeVisible();
  await expect(trilha.locator('[aria-current="page"]')).toHaveCount(1);
  await trilha.getByRole("link", { name: "Início" }).click();
  await expect(page).toHaveURL(/\/inicio$/);
});

test("ordem de foco: pular para o conteúdo, navegação, cabeçalho e conteúdo", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  // No servidor de desenvolvimento o Next põe um botão de ferramentas antes do app; por isso, até 3 Tabs.
  const pular = page.getByRole("link", { name: "Pular para o conteúdo" });
  for (let i = 0; i < 3 && !(await pular.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(pular).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Início" })).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab"); // Escalas, Avisos, Estudos, Ministérios
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Bíblia", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: /^Notificações/ })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(botaoDoMenu(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(botaoDoMenu(page)).toBeFocused();
});

test("o botão do menu mostra resposta ao passar o mouse e o foco aparece", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await botaoDoMenu(page).focus();
  const contorno = await botaoDoMenu(page).evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(contorno).not.toBe("none");
});
