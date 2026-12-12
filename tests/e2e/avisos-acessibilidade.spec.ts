// 015: acessibilidade dos avisos em celular: axe (WCAG AA), uso só por teclado, foco visível, nomes acessíveis e destaque que não depende só de cor.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";
import { focoVisivel, pessoaComAvisos, semViolacoes, tabAte } from "./ajuda/avisos-acessibilidade";

test("/avisos com avisos novos, lidos e resolvidos, o filtro 'Não lidos' e o sino não têm violações", async ({ page }) => {
  const pessoa = await pessoaComAvisos("A11yLista");
  await entrarCom(page, pessoa.email);
  await page.goto("/avisos");
  await expect(page.getByRole("link", { name: "Avisos, 1 não lido" })).toBeVisible();
  await semViolacoes(page, "/avisos");
  await page.getByRole("button", { name: "Não lidos" }).click();
  await expect(page).toHaveURL(/filtro=nao_lidos/);
  await semViolacoes(page, "/avisos?filtro=nao_lidos");
  await semRolagemHorizontal(page, "/avisos (celular)");
});

test("o destaque dos não lidos e dos resolvidos vem em texto, não só em cor", async ({ page }) => {
  const pessoa = await pessoaComAvisos("A11yTexto");
  await entrarCom(page, pessoa.email);
  await page.goto("/avisos");
  await expect(page.getByText("Novo", { exact: true })).toHaveCount(1);
  await expect(page.getByText("Lido", { exact: true })).toHaveCount(1);
  await expect(page.getByText("Resolvido", { exact: true })).toHaveCount(1);
});

test("só pelo teclado: do sino à lista, aos filtros e a abrir um aviso, com foco visível", async ({ page }) => {
  const pessoa = await pessoaComAvisos("A11yTeclado");
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  await tabAte(page, /^Avisos, 1 não lido/);
  await focoVisivel(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/avisos$/);
  await tabAte(page, /^Não lidos$/);
  await focoVisivel(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/filtro=nao_lidos/);
  await tabAte(page, /Informativo novo/);
  await focoVisivel(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/informativos$/);
});

test("/conta/avisos: chaves e ações pelo teclado, nomes acessíveis e sem violações", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("A11yPref");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/avisos");
  await semViolacoes(page, "/conta/avisos");
  // Tab entra no primeiro grupo de opções (o campo de escolha não tem texto, então o foco é conferido pelo tipo).
  for (let i = 0; i < 40 && !(await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.type === "radio")); i += 1) await page.keyboard.press("Tab");
  // O contorno de foco é desenhado no cartão da opção (o campo em si é transparente), como nas demais telas que usam `Opcao`.
  const contorno = await page.evaluate(() => {
    const c = getComputedStyle((document.activeElement as HTMLElement).closest("label") as HTMLElement);
    return { estilo: c.outlineStyle, largura: parseFloat(c.outlineWidth) };
  });
  expect(contorno.estilo).not.toBe("none");
  expect(contorno.largura).toBeGreaterThanOrEqual(2);
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.checked)).toBe(true);
  await expect(page.getByRole("radiogroup").first()).toBeVisible();
  await semRolagemHorizontal(page, "/conta/avisos (celular)");
});

test("o convite da tela inicial e o bloco de ativação sem suporte não têm violações", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("A11yConvite");
  await page.addInitScript(() => {
    // Navegador sem avisos no aparelho: o bloco explica e não mostra ação que não funciona.
    delete (window as unknown as Record<string, unknown>).PushManager;
  });
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  await expect(page.getByRole("heading", { level: 2, name: "Receba seus avisos na tela do aparelho" })).toBeVisible();
  await semViolacoes(page, "/inicio com o convite");
  await page.goto("/conta/avisos");
  await expect(page.getByText(/não consegue receber avisos fora do app/)).toBeVisible();
  await semViolacoes(page, "/conta/avisos sem suporte");
});

test("as telas novas cabem em 360, 768 e 1280 px, sem rolagem horizontal e sem violações", async ({ page }) => {
  const pessoa = await pessoaComAvisos("A11yLarguras");
  await entrarCom(page, pessoa.email);
  for (const largura of [360, 768, 1280]) {
    await page.setViewportSize({ width: largura, height: 800 });
    for (const caminho of ["/inicio", "/avisos", "/conta/avisos"]) {
      await page.goto(caminho);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await semRolagemHorizontal(page, `${caminho} em ${largura}px`);
    }
    await semViolacoes(page, `/conta/avisos em ${largura}px`);
  }
});
