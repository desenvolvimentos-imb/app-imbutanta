// Feature 029, uso no celular e no computador: no celular, a lista é uma coluna de cartões e os filtros abrem numa folha; no computador (≥ 1024 px), uma tabela com os filtros
// fixos ao lado. Sem rolagem horizontal em nenhuma largura.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

for (const largura of [320, 360, 768, 1024, 1920]) {
  test(`${largura}px: sem rolagem horizontal e com os filtros certos`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 900 });
    await entrarCom(page, m.atores.ADM.email);
    await page.goto("/historico");
    await expect(page.getByRole("heading", { name: "Histórico de atividades" })).toBeVisible();
    const largo = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(largo).toBe(false);
    if (largura < 1024) {
      const botao = page.getByRole("button", { name: /^Filtros/ });
      await expect(botao).toBeVisible();
      await botao.click();
      await expect(page.getByRole("dialog", { name: "Filtros do histórico" })).toBeVisible();
      await expect(page.getByRole("dialog").getByLabel("Texto do item")).toBeVisible();
    } else {
      await expect(page.getByRole("button", { name: /^Filtros/ })).toBeHidden();
      await expect(page.getByRole("form", { name: "Filtros do histórico" }).getByLabel("Texto do item")).toBeVisible();
    }
  });
}

test("320px: o texto longo de cada cartão quebra em linhas dentro do cartão, sem estourar", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/historico");
  const cartoes = page.getByTestId("lista-historico").locator("ul a");
  await expect(cartoes.first()).toBeVisible();
  const estouros = await cartoes.evaluateAll((els) => els.filter((a) => a.scrollWidth > a.clientWidth + 1 || a.getBoundingClientRect().right > window.innerWidth).length);
  expect(estouros).toBe(0);
});
