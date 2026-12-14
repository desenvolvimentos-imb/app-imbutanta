// Feature 020, computador: cartões numa faixa única (028: colunas por largura, sem cartão sozinho), visão geral do administrador (alfabética, ordenável por escolha, com a
// notificação) e operação só por teclado. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { semRolagemHorizontal } from "./ajuda/navegacao";
import { criarEscalasDeRelatorio, medirFaixa } from "./ajuda/relatorios";
import { colunasDaFaixa, type LarguraDaFaixa } from "../../src/lib/relatorios/faixa";
import { focoVisivel, semViolacoes, tabAte } from "./ajuda/notificacoes-acessibilidade";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
  await criarEscalasDeRelatorio(m);
});

// Largura da janela → a largura de tela (breakpoint) que vale para ela: lg ≥ 1024, xl ≥ 1280, 2xl ≥ 1536.
const LARGURAS: { px: number; largura: LarguraDaFaixa }[] = [
  { px: 1024, largura: "lg" },
  { px: 1280, largura: "xl" },
  { px: 1440, largura: "xl" },
  { px: 1920, largura: "doisXl" },
];

test("cartões numa faixa única, com as colunas de cada largura e sem cartão sozinho; sem rolagem horizontal; axe sem violações", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/relatorios");
  await page.getByLabel("Período", { exact: true }).selectOption("ultimos-3-meses");
  await expect(page.getByTestId("equilibrio-escalas")).toBeVisible();
  const total = await page.getByTestId("cartao-numero").count();
  expect(total).toBeGreaterThan(3);
  for (const { px, largura } of LARGURAS) {
    await page.setViewportSize({ width: px, height: 900 });
    const colunas = colunasDaFaixa(total).colunas[largura];
    await expect.poll(async () => (await medirFaixa(page)).linhas[0]?.quantidade, { message: `colunas da faixa a ${px} px` }).toBe(colunas);
    const faixa = await medirFaixa(page);
    expect(faixa.faixas, "uma só faixa").toBe(1);
    expect(faixa.cartoesNaFaixa, "todos os cartões estão na faixa").toBe(total);
    for (const linha of faixa.linhas) {
      expect(linha.quantidade).toBeLessThanOrEqual(colunas);
      if (total % colunas === 0 && colunas > 1) expect(linha.quantidade, `cartão sozinho a ${px} px`).toBe(colunas);
      expect(Math.abs(linha.esquerda - faixa.esquerda), `buraco à esquerda a ${px} px`).toBeLessThanOrEqual(2);
      expect(Math.abs(linha.direita - faixa.direita), `buraco à direita a ${px} px`).toBeLessThanOrEqual(2);
    }
    await semRolagemHorizontal(page, `relatórios a ${px} px`);
  }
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
