// 024, história 2 no celular: alternar Lista/Mês (a escolha fica no aparelho), marcas com símbolo e número, dia aberto abaixo da grade.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

test("alterna para Mês, lembra a escolha, mostra marca com símbolo e número e abre o dia abaixo", async ({ page }) => {
  const e = await criarEventoDeTeste({ titulo: "Evento de teste do mês", data: dataEmDias(0), tipo: "culto" });
  try {
    const pessoa = await criarPessoaSemPendencias("Mes");
    await entrarCom(page, pessoa.email);
    await page.goto("/agenda");
    await expect(page.getByTestId("visao-lista")).toBeVisible();
    await expect(page.getByTestId("visao-mes")).toBeHidden();
    await page.getByRole("button", { name: "Mês" }).click();
    await expect(page.getByTestId("visao-mes")).toBeVisible();
    await expect(page.getByRole("button", { name: "Mês" })).toHaveAttribute("aria-pressed", "true");
    await semRolagemHorizontal(page, "mês da agenda");
    const hoje = page.getByRole("gridcell").getByRole("button", { name: /hoje, \d+ evento/ });
    await expect(hoje).toContainText("◆");
    await hoje.click();
    await expect(page.getByTestId("dia-aberto").getByText("Evento de teste do mês")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("visao-mes")).toBeVisible();
    await expect(page.getByTestId("visao-lista")).toBeHidden();
  } finally {
    await e.limpar();
  }
});

test("mês anterior e próximo mantêm o filtro", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("MesFiltro");
  await entrarCom(page, pessoa.email);
  await page.goto("/agenda?filtro=igreja");
  await page.getByRole("button", { name: "Mês" }).click();
  await page.getByRole("link", { name: "Próximo mês" }).click();
  await expect(page).toHaveURL(/filtro=igreja/);
  await expect(page).toHaveURL(/mes=\d{4}-\d{2}/);
  await expect(page.getByRole("link", { name: "Hoje" })).toBeVisible();
});
