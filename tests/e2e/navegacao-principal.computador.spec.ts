// Navegação principal em computador: coluna lateral fixa, sem barra inferior, mesmos destinos e nomes; conteúdo com limite
// de largura em monitor grande; zoom de 200% (viewport de 640 px) volta à barra inferior sem cortar nada.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { navegacaoPrincipal, semRolagemHorizontal } from "./ajuda/navegacao";
import { TAMANHOS } from "./ajuda/tamanhos";

test("1280 px: coluna lateral fixa à esquerda, mesmos cinco destinos", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  const nav = navegacaoPrincipal(page);
  await expect(nav.getByRole("link")).toHaveText([/^Início$/, /^Escalas/, /^Informativos$/, /^Estudos$/, /^Ministérios$/]);
  const caixa = await nav.boundingBox();
  expect(caixa).not.toBeNull();
  expect(caixa!.x).toBe(0);
  expect(caixa!.width).toBeLessThan(300); // coluna, não barra
  expect(caixa!.height).toBeGreaterThan(500);
  // Fica visível ao rolar (fixa).
  await page.goto("/informativos");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(nav).toBeInViewport();
  await semRolagemHorizontal(page, "/informativos em 1280 px");
});

test("1920 px: o conteúdo não passa do limite de largura", async ({ page }) => {
  await page.setViewportSize(TAMANHOS.monitorGrande);
  await entrarCom(page, "membro@teste.local");
  const largura = await page.locator("main#conteudo").evaluate((el) => el.getBoundingClientRect().width);
  expect(largura).toBeLessThanOrEqual(90 * 16 + 1);
});

test("640 px (zoom de 200% em 1280): barra inferior, cinco destinos inteiros, sem rolagem lateral", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await entrarCom(page, "membro@teste.local");
  const caixa = await navegacaoPrincipal(page).boundingBox();
  expect(caixa!.width).toBeGreaterThanOrEqual(600);
  expect(caixa!.height).toBeLessThan(100); // barra, não coluna
  await semRolagemHorizontal(page, "/inicio em 640 px");
});
