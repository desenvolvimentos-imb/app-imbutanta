// 024, história 2 no computador: abre em Mês, mostra títulos e "+N", teclado (setas, Enter) e foco visível.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

test("abre em Mês, mostra títulos e '+N', e navega pelo teclado", async ({ page }) => {
  const hoje = dataEmDias(0);
  const eventos = await Promise.all(["A", "B", "C", "D", "E"].map((l) => criarEventoDeTeste({ titulo: `Evento de teste ${l}`, data: hoje })));
  try {
    const pessoa = await criarPessoaSemPendencias("MesPc");
    await entrarCom(page, pessoa.email);
    await page.goto("/agenda");
    await expect(page.getByTestId("visao-mes")).toBeVisible();
    await expect(page.getByTestId("visao-lista")).toBeHidden();
    const celula = page.getByRole("gridcell").getByRole("button", { name: /hoje, \d+ eventos/ });
    await expect(celula).toContainText("+");
    await celula.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("gridcell").getByRole("button").and(page.locator(":focus"))).toHaveCount(1);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("dia-aberto").getByTestId("cartao-evento")).toHaveCount(6); // os 5 criados aqui + o culto semanal do seed
    const resultado = await new AxeBuilder({ page }).include("main").analyze();
    expect(resultado.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  } finally {
    await Promise.all(eventos.map((e) => e.limpar()));
  }
});
