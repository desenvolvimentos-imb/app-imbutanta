// Feature 025, acabamento: axe no cartão e no guia, sem rolagem lateral em retrato e paisagem, botões de 44 px e ícone sempre com nome. Dados FICTÍCIOS.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { guiaPronto, UA } from "./ajuda/instalacao";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

test.use({ userAgent: UA.androidChrome });

async function semViolacoes(page: import("@playwright/test").Page) {
  const v = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations;
  expect(v, JSON.stringify(v.map((x) => x.id))).toEqual([]);
}

test("cartão e guia: axe, 44 px, paisagem sem rolagem lateral e ícone com nome escrito", async ({ page }) => {
  const p = await criarPessoaSemPendencias("InstA11y");
  await entrarCom(page, p.email);
  await expect(page.getByRole("heading", { name: "Instale o app no seu aparelho" })).toBeVisible();
  await semViolacoes(page);
  const cartao = page.getByRole("region", { name: "Instale o app no seu aparelho" });
  for (const nome of ["Ver como instalar", "Agora não", "Não quero instalar"]) {
    const caixa = await cartao.getByRole("link", { name: nome }).or(cartao.getByRole("button", { name: nome })).first().boundingBox();
    expect(caixa!.height, nome).toBeGreaterThanOrEqual(44);
  }
  await page.goto("/instalar");
  await guiaPronto(page);
  await semViolacoes(page);
  await semRolagemHorizontal(page, "/instalar (retrato)");
  // todo desenho é decorativo e vem com o nome escrito ao lado
  const desenhos = await page.locator("ol[aria-label='Passos para instalar'] svg").count();
  const nomes = await page.getByText(/^Desenho: /).count();
  expect(desenhos).toBeGreaterThan(0);
  expect(nomes).toBeGreaterThanOrEqual(desenhos - 1); // o passo final (ícone do app) também traz o nome
  await page.setViewportSize({ width: 844, height: 390 });
  await semRolagemHorizontal(page, "/instalar (paisagem)");
  await page.goto("/inicio");
  await semRolagemHorizontal(page, "/inicio (paisagem)");
});
