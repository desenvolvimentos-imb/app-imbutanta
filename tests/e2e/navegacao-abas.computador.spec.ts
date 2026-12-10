// Abas por teclado e ações da área, em computador.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";

test("as abas e as ações da área são operáveis só pelo teclado, com o foco visível", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto("/informativos");
  // 021: "Arquivados" é o link no fim da lista, não mais uma aba.
  const arquivados = page.getByRole("link", { name: "Ver informativos arquivados" });
  await arquivados.focus();
  expect(await arquivados.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/informativos\/arquivados$/);
});

test("no computador, Novo informativo e Novo estudo ficam na linha do título (e não flutuam)", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  for (const [area, novo] of [["informativos", "Novo informativo"], ["estudos", "Novo estudo"]] as const) {
    await page.goto(`/${area}`);
    const botao = page.getByRole("link", { name: novo });
    await expect(botao).toBeVisible();
    await expect(botao).toHaveCount(1); // o botão flutuante do celular não está na tela
    expect(await botao.evaluate((el) => getComputedStyle(el).position)).not.toBe("fixed");
  }
});
