import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

test("em computador, as opções da central ficam em grade (mais de uma coluna)", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor`);
  // 021: cada grupo é uma lista dentro de um cartão; em tela larga os grupos ficam lado a lado (mais de uma coluna).
  const grupos = page.getByRole("main").locator("section[aria-labelledby^='grupo-']");
  expect(await grupos.count()).toBeGreaterThan(1);
  const caixas = await grupos.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
  expect(new Set(caixas).size).toBeGreaterThan(1);
  await expect(page.getByRole("main").getByRole("link", { name: /Gerar escalas/ })).toBeVisible();
});
