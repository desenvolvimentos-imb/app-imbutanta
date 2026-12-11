// 024, acabamento: axe nas telas da agenda (celular), só teclado, "reduzir movimento" e nome acessível das reações. Dados FICTÍCIOS.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

async function semViolacoes(page: import("@playwright/test").Page) {
  const v = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations;
  expect(v, JSON.stringify(v.map((x) => x.id))).toEqual([]);
}

test("lista, mês e detalhe sem violações do axe, sem rolagem lateral, e cada reação tem nome em texto", async ({ page }) => {
  const e = await criarEventoDeTeste({ titulo: "Evento de teste acessível", data: dataEmDias(2), pedePresenca: true, local: "Templo" });
  try {
    const p = await criarPessoaSemPendencias("AcessAgenda");
    await entrarCom(page, p.email);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/agenda");
    await semViolacoes(page);
    await semRolagemHorizontal(page, "/agenda (celular)");
    await page.getByRole("button", { name: "Mês" }).click();
    await semViolacoes(page);
    await semRolagemHorizontal(page, "/agenda mês (celular)");
    await page.goto(`/agenda/${e.ocorrenciaId}`);
    await semViolacoes(page);
    for (const nome of ["Curtir", "Amei", "Orar", "Celebrar", "Sorriso"]) {
      await expect(page.getByRole("region", { name: "Reações" }).getByRole("button", { name: new RegExp(nome) })).toBeVisible();
    }
    // Só teclado: foco chega às reações.
    await page.getByRole("region", { name: "Reações" }).getByRole("button", { name: /Curtir/ }).focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("region", { name: "Reações" }).getByRole("button", { name: /Amei/ })).toBeFocused();
  } finally {
    await e.limpar();
  }
});

test("formulário e gerenciar sem violações do axe (administrador)", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto("/agenda/gerenciar/novo");
  await semViolacoes(page);
  await page.goto("/agenda/gerenciar");
  await semViolacoes(page);
});
