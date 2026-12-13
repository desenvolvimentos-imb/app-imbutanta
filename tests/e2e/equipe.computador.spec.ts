// 027: a Equipe no computador (1280 px): tabela com Aptidões, painel centralizado e fechamento pelo teclado; sem rolagem lateral.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { entrarCom } from "./ajuda/login";

test("Equipe em tabela: colunas, painel por teclado e acessibilidade", async ({ page }) => {
  const c = await criarLouvorDeTeste(3);
  await c.admin.from("aptidoes").insert({ funcao_id: c.funcaoId("Vocal"), perfil_id: c.pessoas[0].id, tipo: "principal" });
  await page.setViewportSize({ width: 1280, height: 900 });
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/equipe`);

  const tabela = page.getByRole("table", { name: "Equipe" });
  await expect(tabela.getByRole("columnheader", { name: "Aptidões" })).toBeVisible();
  await expect(tabela.getByRole("row").filter({ hasText: c.pessoas[0].nome })).toContainText("Vocal");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: `Ações de ${c.pessoas[0].nome}` }).click();
  const painel = page.getByRole("dialog", { name: c.pessoas[0].nome });
  await expect(painel).toBeVisible();
  const resultado = await new AxeBuilder({ page }).include("dialog").analyze();
  expect(resultado.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(painel).toBeHidden();
  await expect(page.getByRole("button", { name: `Ações de ${c.pessoas[0].nome}` })).toBeFocused();
});
