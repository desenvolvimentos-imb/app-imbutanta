// 015: acessibilidade das notificações em celular: axe (WCAG AA), uso só por teclado, foco visível, nomes acessíveis e destaque que não depende só de cor.
import { expect, test } from "@playwright/test";
import { filtro, escolherFiltro } from "./ajuda/filtro";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";
import { focoVisivel, pessoaComNotificacoes, semViolacoes, tabAte } from "./ajuda/notificacoes-acessibilidade";

test("/notificacoes com notificações novas, lidos e resolvidos, o filtro 'Não lidas' e o sino não têm violações", async ({ page }) => {
  const pessoa = await pessoaComNotificacoes("A11yLista");
  await entrarCom(page, pessoa.email);
  await page.goto("/notificacoes");
  await expect(page.getByRole("link", { name: "Notificações, 1 não lida" })).toBeVisible();
  await semViolacoes(page, "/notificacoes");
  await escolherFiltro(page, "Mostrar notificações", "Não lidas");
  await expect(page).toHaveURL(/filtro=nao_lidos/);
  await semViolacoes(page, "/notificacoes?filtro=nao_lidos");
  await semRolagemHorizontal(page, "/notificacoes (celular)");
});

test("o destaque dos não lidos e dos resolvidos vem em texto, não só em cor", async ({ page }) => {
  const pessoa = await pessoaComNotificacoes("A11yTexto");
  await entrarCom(page, pessoa.email);
  await page.goto("/notificacoes");
  await expect(page.getByText("Nova", { exact: true })).toHaveCount(1);
  await expect(page.getByText("Lida", { exact: true })).toHaveCount(1);
  await expect(page.getByText("Resolvida", { exact: true })).toHaveCount(1);
});

test("só pelo teclado: do sino à lista, aos filtros e a abrir uma notificação, com foco visível", async ({ page }) => {
  const pessoa = await pessoaComNotificacoes("A11yTeclado");
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  await tabAte(page, /^Notificações, 1 não lida/);
  await focoVisivel(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/notificacoes$/);
  await tabAte(page, /^Mostrar notificações/);
  await focoVisivel(page);
  // O foco vai ao <select>: Enter não escolhe opção, a seta para baixo sim (cada opção navega).
  await expect(filtro(page, "Mostrar notificações")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page).toHaveURL(/filtro=nao_lidos/);
  await tabAte(page, /Aviso novo/);
  await focoVisivel(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/avisos$/);
});

test("/conta/notificacoes: chaves e ações pelo teclado, nomes acessíveis e sem violações", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("A11yPref");
  await entrarCom(page, pessoa.email);
  await page.goto("/conta/notificacoes");
  await semViolacoes(page, "/conta/notificacoes");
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
  await semRolagemHorizontal(page, "/conta/notificacoes (celular)");
});

test("o convite da tela inicial e o bloco de ativação sem suporte não têm violações", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("A11yConvite");
  await page.addInitScript(() => {
    // Navegador sem notificações no aparelho: o bloco explica e não mostra ação que não funciona.
    delete (window as unknown as Record<string, unknown>).PushManager;
  });
  await entrarCom(page, pessoa.email);
  await page.goto("/inicio");
  await expect(page.getByRole("heading", { level: 2, name: "Receba suas notificações na tela do aparelho" })).toBeVisible();
  await semViolacoes(page, "/inicio com o convite");
  await page.goto("/conta/notificacoes");
  await expect(page.getByText(/não consegue receber notificações fora do app/)).toBeVisible();
  await semViolacoes(page, "/conta/notificacoes sem suporte");
});

test("as telas novas cabem em 360, 768 e 1280 px, sem rolagem horizontal e sem violações", async ({ page }) => {
  const pessoa = await pessoaComNotificacoes("A11yLarguras");
  await entrarCom(page, pessoa.email);
  for (const largura of [360, 768, 1280]) {
    await page.setViewportSize({ width: largura, height: 800 });
    for (const caminho of ["/inicio", "/notificacoes", "/conta/notificacoes"]) {
      await page.goto(caminho);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await semRolagemHorizontal(page, `${caminho} em ${largura}px`);
    }
    await semViolacoes(page, `/conta/notificacoes em ${largura}px`);
  }
});
