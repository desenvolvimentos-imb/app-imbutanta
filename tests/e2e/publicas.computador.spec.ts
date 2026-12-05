// Telas públicas em computador (specs/012, História 7): entrada em dois painéis, leitura legal e página pública de
// informativos sem rolagem horizontal em 1280 e 1920 px. Dados fictícios.
import { expect, test } from "@playwright/test";
import { semRolagemHorizontal } from "./ajuda/navegacao";

const ENTRADA = ["/entrar", "/cadastrar", "/recuperar-senha"];
const PUBLICAS = [...ENTRADA, "/privacidade", "/termos", "/informativos-publicos"];

for (const largura of [1280, 1920]) {
  test(`${largura} px: telas públicas sem rolagem horizontal`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 900 });
    for (const rota of PUBLICAS) {
      await page.goto(rota);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await semRolagemHorizontal(page, `${rota} em ${largura} px`);
    }
  });
}

test("1280 px: as telas de entrada mostram o painel da marca ao lado do formulário", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const rota of ENTRADA) {
    await page.goto(rota);
    await expect(page.getByText("Escalas, informativos e estudos da Igreja Metodista no Butantã.")).toBeVisible();
    const form = await page.getByRole("main").boundingBox();
    expect(form!.x, `${rota}: formulário à direita do painel`).toBeGreaterThan(300);
  }
});

test("360 px: a entrada volta a uma coluna, com o nome da igreja no topo e sem o painel", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/entrar");
  await expect(page.getByText("Escalas, informativos e estudos da Igreja Metodista no Butantã.")).toBeHidden();
  await expect(page.getByRole("main").getByText("IM Butantã")).toBeVisible();
  await semRolagemHorizontal(page, "/entrar em 360 px");
});
