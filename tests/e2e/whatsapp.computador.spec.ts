// 013 / História 7 em tela de computador: a lista de participantes sem rolagem horizontal e a ação alcançável pelo teclado.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";

const LOUVOR = "22222222-2222-2222-2222-222222222201";

test("1440 px: lista de participantes sem rolagem horizontal e a ação do WhatsApp por teclado", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${LOUVOR}/equipe`);
  await expect(page.getByRole("link", { name: /Abrir conversa no WhatsApp com Marta Membro/ })).toBeVisible();

  const rolagem = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(rolagem).toBeLessThanOrEqual(0);

  const link = page.getByRole("link", { name: /Abrir conversa no WhatsApp com Marta Membro/ });
  await link.focus();
  await expect(link).toBeFocused();
});
