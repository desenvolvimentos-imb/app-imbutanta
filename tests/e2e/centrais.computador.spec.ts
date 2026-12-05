import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

test("em computador, as opções da central ficam em grade (mais de uma coluna)", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor`);
  const links = page.getByRole("main").getByRole("link", { name: /Gerar escalas|Conferência do mês|Relatório de participações/ });
  const caixas = await links.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
  expect(new Set(caixas).size).toBeGreaterThan(1);
});
