// Feature 020, computador: cartões lado a lado, visão geral do administrador (alfabética, ordenável por escolha, com a notificação) e operação só por teclado. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { semRolagemHorizontal } from "./ajuda/navegacao";
import { criarEscalasDeRelatorio } from "./ajuda/relatorios";
import { focoVisivel, semViolacoes, tabAte } from "./ajuda/notificacoes-acessibilidade";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
  await criarEscalasDeRelatorio(m);
});

test("cartões lado a lado e sem rolagem horizontal; axe sem violações", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/relatorios");
  await page.getByLabel("Período", { exact: true }).selectOption("ultimos-3-meses");
  await expect(page.getByTestId("equilibrio-escalas")).toBeVisible();
  const caixas = await page.getByTestId("cartao-numero").evaluateAll((els) => els.slice(0, 3).map((e) => e.getBoundingClientRect().top));
  expect(new Set(caixas.map(Math.round)).size, "os 3 primeiros cartões ficam na mesma linha").toBe(1);
  await semRolagemHorizontal(page, "relatórios no computador");
  await semViolacoes(page, "/relatorios (computador)");
});

test("visão geral: alfabética por padrão, ordenável por escolha, com a notificação de que não compara", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/relatorios");
  await expect(page.getByLabel("Ministério")).toHaveValue("todos");
  const visao = page.getByTestId("visao-geral");
  await expect(visao).toContainText("não comparam o valor dos ministérios");
  const nomes = async () => (await visao.locator("tbody th").allTextContents()).map((t) => t.trim());
  const alfabetica = await nomes();
  expect(alfabetica.length).toBeGreaterThan(1);
  expect(alfabetica).toEqual([...alfabetica].sort((a, b) => a.localeCompare(b, "pt-BR")));
  expect(alfabetica).not.toContain(m.ministerios.Z.nome); // desativado

  await visao.getByLabel("Ordenar por").selectOption("pendentes");
  const porPendentes = await nomes();
  expect([...porPendentes].sort()).toEqual([...alfabetica].sort()); // a ordem é escolha de quem consulta; os ministérios são os mesmos
  await visao.getByLabel("Ordenar por").selectOption("alfabetica");
  expect(await nomes()).toEqual(alfabetica);
  await expect(visao).not.toContainText(/melhor|pior/i);
  await semViolacoes(page, "/relatorios (visão geral)");
});

test("só com teclado: os filtros e os botões de saída recebem foco visível", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/relatorios");
  await tabAte(page, /Ministério/);
  await focoVisivel(page);
  await tabAte(page, /Período/);
  await tabAte(page, /Baixar planilha/);
  await focoVisivel(page);
  await tabAte(page, /Imprimir/);
});
