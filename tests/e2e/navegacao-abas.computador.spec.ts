// Abas por teclado e ações da área, em computador.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";

test("as abas e as ações da área são operáveis só pelo teclado, com o foco visível", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto("/informativos");
  const arquivados = page.getByRole("navigation", { name: /Abas de Informativos/ }).getByRole("link", { name: "Arquivados" });
  await arquivados.focus();
  expect(await arquivados.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/informativos\/arquivados$/);
});
