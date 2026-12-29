// 028 (história 2, RF-004 a RF-006), computador (1280 px): as faixas de controles (abas, filtros, busca, alternador) ocupam a largura da
// área de conteúdo, sem ficar estreitas e coladas à esquerda sobre um conteúdo largo. Só dados do seed e do banco local (fictícios).
//
// Como se mede: o conteúdo é o `<main>` sem as folgas laterais. Para os controles que devem se espalhar (seletores, buscas, alternador),
// a faixa é a união das caixas dos controles: a borda esquerda da primeira e a direita da última têm de bater com as do conteúdo (±1 px).
// No Relatório e no Participações do mês os controles ficam no tamanho natural (campos de 16 a 20 rem; botões), então ali a faixa medida é a
// do próprio contêiner, e o primeiro controle tem de começar na borda esquerda do conteúdo.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";

const TOLERANCIA = 1;
const LOUVOR = "22222222-2222-2222-2222-222222222201"; // seed
const LARGURA_DA_LEITURA = 44 * 16; // `Pagina variante="leitura"` (max-w-[44rem])

type Caixa = { esquerda: number; direita: number };

/** A área de conteúdo: o `<main>` sem as folgas laterais. */
async function conteudo(page: Page): Promise<Caixa> {
  return page.locator("main#conteudo").evaluate((el) => {
    const r = el.getBoundingClientRect();
    const css = getComputedStyle(el);
    return { esquerda: r.left + parseFloat(css.paddingLeft), direita: r.right - parseFloat(css.paddingRight) };
  });
}

/** A caixa que envolve todos os controles (a faixa). */
async function faixaDe(controles: Locator[]): Promise<Caixa> {
  const caixas = await Promise.all(
    controles.map(async (c) => {
      await expect(c).toBeVisible();
      return (await c.boundingBox())!;
    }),
  );
  return { esquerda: Math.min(...caixas.map((b) => b.x)), direita: Math.max(...caixas.map((b) => b.x + b.width)) };
}

function esperarIgual(faixa: Caixa, esperado: Caixa, descricao: string) {
  expect(Math.abs(faixa.esquerda - esperado.esquerda), `${descricao}: borda esquerda (${faixa.esquerda} x ${esperado.esquerda})`).toBeLessThanOrEqual(TOLERANCIA);
  expect(Math.abs(faixa.direita - esperado.direita), `${descricao}: borda direita (${faixa.direita} x ${esperado.direita})`).toBeLessThanOrEqual(TOLERANCIA);
}

/** A faixa formada por estes controles tem a largura do conteúdo (ou, nas telas de leitura, a largura da coluna de leitura). */
async function faixaNaLarguraDoConteudo(page: Page, descricao: string, controles: Locator[], opcoes: { leitura?: boolean } = {}) {
  const area = await conteudo(page);
  const esperado = opcoes.leitura ? { esquerda: area.esquerda, direita: area.esquerda + Math.min(area.direita - area.esquerda, LARGURA_DA_LEITURA) } : area;
  esperarIgual(await faixaDe(controles), esperado, descricao);
}

test.beforeEach(async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
});

test("Agenda: filtro e alternador dividem a faixa na largura da área; o calendário fica abaixo, na largura inteira", async ({ page }) => {
  await page.goto("/agenda");
  await faixaNaLarguraDoConteudo(page, "Agenda", [
    page.getByRole("combobox", { name: "Filtrar a agenda por ministério" }),
    page.getByRole("group", { name: "Ver como" }),
  ]);

  const area = await conteudo(page);
  const mes = page.getByTestId("visao-mes");
  await expect(mes).toBeVisible(); // no computador a visão padrão é o Mês
  esperarIgual(await faixaDe([mes]), area, "Agenda: visão do mês");
  const calendario = page.getByRole("grid", { name: /^Calendário de/ });
  esperarIgual(await faixaDe([calendario]), area, "Agenda: calendário");
  const faixa = (await page.getByRole("group", { name: "Ver como" }).boundingBox())!;
  const grade = (await calendario.boundingBox())!;
  expect(grade.y, "o calendário fica abaixo da faixa de controles").toBeGreaterThan(faixa.y + faixa.height);
});

test("Avisos: o filtro de ministério ocupa a largura da área", async ({ page }) => {
  await page.goto("/avisos");
  await faixaNaLarguraDoConteudo(page, "Avisos", [page.getByRole("combobox", { name: "Filtrar avisos por ministério" })]);
});

test("Estudos: a busca e os dois filtros ocupam a largura da área", async ({ page }) => {
  await page.goto("/estudos");
  await faixaNaLarguraDoConteudo(page, "Estudos: busca", [
    page.getByRole("searchbox", { name: "Buscar por título" }),
    page.getByRole("button", { name: "Buscar", exact: true }),
  ]);
  await faixaNaLarguraDoConteudo(page, "Estudos: filtros", [
    page.getByRole("combobox", { name: "Filtrar estudos por ministério" }),
    page.getByRole("combobox", { name: "Filtrar por conclusão" }),
  ]);
});

test("gestões: os filtros e o seletor Estudos | Trilhas ocupam a largura da área", async ({ page }) => {
  await page.goto("/avisos/gerenciar");
  await faixaNaLarguraDoConteudo(page, "Gerenciar avisos", [
    page.getByRole("combobox", { name: "Filtrar por escopo" }),
    page.getByRole("combobox", { name: "Filtrar por situação" }),
  ]);

  await page.goto("/estudos/gerenciar");
  await faixaNaLarguraDoConteudo(page, "Gerenciar estudos: filtros", [
    page.getByRole("combobox", { name: "Filtrar por escopo" }),
    page.getByRole("combobox", { name: "Filtrar por situação" }),
  ]);
  // O seletor é o controle segmentado inteiro (a trilha tem 4 px de folga em volta dos botões).
  const seletor = page.getByRole("navigation", { name: "Gerenciar", exact: true });
  await faixaNaLarguraDoConteudo(page, "Gerenciar estudos: seletor", [seletor]);

  await page.goto("/estudos/trilhas/gerenciar");
  await faixaNaLarguraDoConteudo(page, "Gerenciar trilhas: seletor", [seletor]);

  await page.goto("/agenda/gerenciar");
  await faixaNaLarguraDoConteudo(page, "Gerenciar agenda", [
    page.getByRole("searchbox", { name: "Buscar por título" }),
    page.getByRole("combobox", { name: "Ministério" }),
    page.getByRole("button", { name: "Buscar", exact: true }),
  ]);
});

test("Equipe: a busca e o filtro de papel ocupam a largura da área", async ({ page }) => {
  await page.goto(`/ministerios/${LOUVOR}/equipe`);
  await faixaNaLarguraDoConteudo(page, "Equipe", [
    page.getByRole("searchbox", { name: "Buscar na equipe" }),
    page.getByRole("combobox", { name: "Filtrar por papel" }),
  ]);
});

test("Usuários: a busca e o filtro de papel ocupam a largura da área", async ({ page }) => {
  await page.goto("/usuarios");
  const aprovados = page.getByRole("region", { name: /^Aprovados/ });
  await faixaNaLarguraDoConteudo(page, "Usuários", [
    aprovados.getByRole("searchbox", { name: "Buscar pessoa por nome" }),
    aprovados.getByRole("combobox", { name: "Filtrar por papel" }),
  ]);
});

test("Notificações: o filtro ocupa a largura da coluna de leitura", async ({ page }) => {
  await page.goto("/notificacoes");
  await faixaNaLarguraDoConteudo(page, "Notificações", [page.getByRole("combobox", { name: "Mostrar notificações" })], { leitura: true });
});

test("Relatórios: filtros e botões ficam numa faixa que começa na borda do conteúdo", async ({ page }) => {
  await page.goto("/relatorios");
  const area = await conteudo(page);
  const primeiro = (await page.getByLabel("Ministério", { exact: true }).boundingBox())!;
  expect(Math.abs(primeiro.x - area.esquerda), "o primeiro filtro começa na borda esquerda do conteúdo").toBeLessThanOrEqual(TOLERANCIA);
});

test("Participações do mês: a navegação de mês é do tamanho da área e começa na borda do conteúdo", async ({ page }) => {
  await page.goto(`/ministerios/${LOUVOR}/resultado`);
  const navegacao = page.getByRole("navigation", { name: "Mês das participações" });
  const area = await conteudo(page);
  esperarIgual(await faixaDe([navegacao]), area, "Participações do mês: navegação de mês");
  const anterior = (await navegacao.getByRole("link", { name: "Mês anterior" }).boundingBox())!;
  expect(Math.abs(anterior.x - area.esquerda), "o botão anterior começa na borda esquerda do conteúdo").toBeLessThanOrEqual(TOLERANCIA);
});

test("as abas das quatro áreas têm a mesma largura das abas do ministério, que é a da área", async ({ page }) => {
  await page.goto(`/ministerios/${LOUVOR}`);
  const doMinisterio = await faixaDe([page.getByRole("navigation", { name: "Seções do ministério" })]);
  esperarIgual(doMinisterio, await conteudo(page), "abas do ministério");

  for (const [rota, nome] of [
    ["/minhas-escalas", "Abas de Escalas"],
    ["/meus-ministerios", "Abas de Ministérios"],
    ["/agenda", "Abas de Igreja"],
    ["/estudos", "Abas de Estudos"],
  ] as const) {
    await page.goto(rota);
    esperarIgual(await faixaDe([page.getByRole("navigation", { name: nome })]), doMinisterio, `${nome} (${rota}) x abas do ministério`);
  }
});
