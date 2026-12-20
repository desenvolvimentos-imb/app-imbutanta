// 014 / História 7: "Meus dados" em computador (1280 px): axe, sem rolagem horizontal e percurso só com o teclado.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function verificar(page: Page, descricao: string) {
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`), `axe em ${descricao}`).toEqual([]);
  await semRolagemHorizontal(page, descricao);
}

test("axe em Meus dados, na confirmação e nos avisos (computador)", async ({ page }) => {
  // Cinco páginas longas são analisadas em sequência; o limite padrão de 30s interrompe o segundo axe antes de retornar violações.
  test.setTimeout(120_000);
  const pessoa = await criarPessoaSemPendencias("AxeDados");
  await entrarCom(page, pessoa.email);
  for (const rota of ["/meus-dados", "/meus-dados/confirmar?formato=leitura", "/meus-dados?alerta=falha", "/meus-dados?alerta=limite&limite=5&ate=2026-12-08T15%3A00%3A00.000Z", "/meus-dados?confirmado=1&formato=leitura"]) {
    await page.goto(rota);
    await verificar(page, `${rota} (computador)`);
  }
});

test("só com o teclado chega aos botões de baixar", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Teclado");
  await entrarCom(page, pessoa.email);
  await page.goto("/meus-dados");
  const alvo = page.getByRole("button", { name: /arquivo \.html/ });
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await alvo.evaluate((el) => el === document.activeElement)) break;
  }
  await expect(alvo).toBeFocused();
});
