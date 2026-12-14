// 028 (História 11), computador: os relatórios e o Resultado do mês seguem o mesmo padrão. Uma faixa única de cartões (colunas por largura, sem cartão sozinho nem
// buraco), "Como foi calculado" recolhido, todas as tabelas no mesmo envelope, Pendências e Disponibilidade lado a lado, filtros e botões na mesma linha, cartão de
// instalação por último e o Resultado do mês sem a coluna "Observações" quando ela estaria vazia. O celular e a impressão não mudam (conferidos à parte). Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { criarEscalasDeRelatorio, medirFaixa } from "./ajuda/relatorios";
import { semRolagemHorizontal } from "./ajuda/navegacao";
import { colunasDaFaixa, type LarguraDaFaixa } from "../../src/lib/relatorios/faixa";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
  await criarEscalasDeRelatorio(m);
});

async function abrirComoLider(page: Page) {
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/relatorios");
  await page.getByLabel("Período", { exact: true }).selectOption("ultimos-3-meses");
  await expect(page.getByTestId("equilibrio-escalas")).toBeVisible();
}

// Largura da janela → a largura de tela (breakpoint) que vale para ela: lg ≥ 1024, xl ≥ 1280, 2xl ≥ 1536.
const LARGURAS: { px: number; largura: LarguraDaFaixa }[] = [
  { px: 1024, largura: "lg" },
  { px: 1280, largura: "xl" },
  { px: 1440, largura: "xl" },
  { px: 1920, largura: "doisXl" },
];

test("uma só faixa de cartões em 1024, 1280, 1440 e 1920 px: colunas da largura, sem cartão sozinho e sem buraco", async ({ page }) => {
  await abrirComoLider(page);
  const total = await page.getByTestId("cartao-numero").count();
  expect(total).toBeGreaterThan(3);
  for (const { px, largura } of LARGURAS) {
    await page.setViewportSize({ width: px, height: 900 });
    const colunas = colunasDaFaixa(total).colunas[largura];
    await expect.poll(async () => (await medirFaixa(page)).linhas[0]?.quantidade, { message: `colunas da faixa a ${px} px` }).toBe(colunas);
    const faixa = await medirFaixa(page);
    expect(faixa.faixas, `uma só faixa a ${px} px`).toBe(1);
    expect(faixa.cartoesNaFaixa, `todos os cartões na faixa a ${px} px`).toBe(total);
    for (const linha of faixa.linhas) {
      expect(linha.quantidade, `mais colunas que o permitido a ${px} px`).toBeLessThanOrEqual(colunas);
      // Com divisão exata nenhuma linha fica com menos cartões; sem ela, a última estica (abaixo).
      if (total % colunas === 0 && colunas > 1) expect(linha.quantidade, `cartão sozinho a ${px} px`).toBe(colunas);
      expect(Math.abs(linha.esquerda - faixa.esquerda), `buraco à esquerda a ${px} px`).toBeLessThanOrEqual(2);
      expect(Math.abs(linha.direita - faixa.direita), `buraco à direita a ${px} px`).toBeLessThanOrEqual(2);
    }
    await semRolagemHorizontal(page, `relatórios a ${px} px`);
  }
});

test("'Como foi calculado' vem recolhido em cada cartão e abre ao toque", async ({ page }) => {
  await abrirComoLider(page);
  const cartao = page.getByTestId("cartao-numero").first();
  const detalhes = cartao.getByTestId("como-foi-calculado");
  const formula = detalhes.getByText("escalas do ministério com data no período e situação publicada");
  await expect(detalhes).not.toHaveAttribute("open");
  await expect(formula).toBeHidden();
  // No computador só o <details> aparece: a frase solta, que vale no celular e na impressão, fica escondida.
  await expect(cartao.locator("p", { hasText: "Como foi calculado:" })).toBeHidden();

  await detalhes.getByText("Como foi calculado", { exact: true }).click();
  await expect(detalhes).toHaveAttribute("open", "");
  await expect(formula).toBeVisible();
  await detalhes.getByText("Como foi calculado", { exact: true }).click();
  await expect(detalhes).not.toHaveAttribute("open");
});

test("todas as tabelas no mesmo envelope: título dentro, cabeçalho igual, primeira coluna e números alinhados", async ({ page }) => {
  await abrirComoLider(page);
  const tabelas = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLTableElement>("main table")]
      .filter((t) => t.getClientRects().length > 0)
      .map((t) => {
        const secao = t.closest("section");
        const titulo = secao?.querySelector("h2, h3");
        const cabecalhos = [...t.querySelectorAll<HTMLElement>("thead th")];
        const primeiraCelula = t.querySelector<HTMLElement>("tbody tr > :first-child");
        const caixaSecao = secao?.getBoundingClientRect();
        const caixaTitulo = titulo?.getBoundingClientRect();
        return {
          nome: titulo?.textContent?.trim() ?? "(sem título)",
          tituloDentro: !!caixaSecao && !!caixaTitulo && caixaTitulo.top >= caixaSecao.top - 1 && caixaTitulo.bottom <= t.getBoundingClientRect().top + 1,
          cabecalhoNaMesmaLinha: new Set(cabecalhos.map((c) => Math.round(c.getBoundingClientRect().top))).size === 1,
          fundoDoCabecalho: getComputedStyle(cabecalhos[0]).backgroundColor,
          primeiraColuna: primeiraCelula ? `${primeiraCelula.tagName}:${primeiraCelula.getAttribute("scope")}` : "",
        };
      }),
  );
  expect(tabelas.length, "o líder vê ao menos Pendências e Equilíbrio como tabela").toBeGreaterThanOrEqual(2);
  for (const t of tabelas) {
    expect(t.tituloDentro, `${t.nome}: título dentro do envelope`).toBe(true);
    expect(t.cabecalhoNaMesmaLinha, `${t.nome}: cabeçalho alinhado`).toBe(true);
    expect(t.primeiraColuna, `${t.nome}: primeira coluna é th scope=row`).toBe("TH:row");
  }
  expect(new Set(tabelas.map((t) => t.fundoDoCabecalho)).size, "o cabeçalho é igual em todas as tabelas").toBe(1);

  // Números à direita e com algarismos de mesma largura (no Equilíbrio das escalas, a coluna de vezes).
  const equilibrio = page.getByTestId("equilibrio-escalas");
  const alinhamentos = await equilibrio.locator("thead th:last-child, tbody td:last-child").evaluateAll((els) =>
    els.map((e) => ({ alinhamento: getComputedStyle(e).textAlign, numeros: getComputedStyle(e).fontVariantNumeric })),
  );
  expect(alinhamentos.length).toBeGreaterThan(2);
  for (const a of alinhamentos) {
    expect(a.alinhamento).toBe("right");
    expect(a.numeros).toContain("tabular-nums");
  }
});

test("Pendências e Disponibilidade ficam lado a lado em tela larga e empilhadas abaixo disso", async ({ page }) => {
  await abrirComoLider(page);
  const pendencias = page.getByRole("region", { name: "Para agir: escalas dos próximos 14 dias", exact: true });
  const disponibilidade = page.getByRole("region", { name: "Consultas de disponibilidade", exact: true });
  await expect(pendencias).toBeVisible();
  await expect(disponibilidade).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 900 });
  await expect.poll(async () => ((await disponibilidade.boundingBox())?.x ?? 0) > ((await pendencias.boundingBox())?.x ?? 0) + 100).toBe(true);
  const a = (await pendencias.boundingBox())!;
  const b = (await disponibilidade.boundingBox())!;
  expect(Math.abs(a.y - b.y), "mesma linha a 1280 px").toBeLessThanOrEqual(2);
  expect(b.x, "Disponibilidade à direita de Pendências").toBeGreaterThanOrEqual(a.x + a.width - 2);

  await page.setViewportSize({ width: 1024, height: 900 });
  await expect.poll(async () => ((await disponibilidade.boundingBox())?.y ?? 0) > ((await pendencias.boundingBox())?.y ?? 0) + 40).toBe(true);
});

test("filtros e botões de baixar e imprimir na mesma linha", async ({ page }) => {
  await abrirComoLider(page);
  for (const px of [1280, 1440, 1920]) {
    await page.setViewportSize({ width: px, height: 900 });
    const escopo = page.getByLabel("Ministério", { exact: true });
    const periodo = page.getByLabel("Período", { exact: true });
    const baixar = page.getByRole("link", { name: "Baixar planilha" });
    const imprimir = page.getByRole("link", { name: /Imprimir/ });
    await expect.poll(async () => Math.abs(((await periodo.boundingBox())?.y ?? 0) - ((await baixar.boundingBox())?.y ?? 999)), { message: `mesma linha a ${px} px` }).toBeLessThanOrEqual(2);
    const caixas = await Promise.all([escopo, periodo, baixar, imprimir].map((l) => l.boundingBox()));
    const [e, p, b, i] = caixas.map((c) => c!);
    expect(Math.abs(e.y - p.y), `Ministério e Período alinhados a ${px} px`).toBeLessThanOrEqual(2);
    expect(Math.abs(b.y - i.y), `os dois botões alinhados a ${px} px`).toBeLessThanOrEqual(2);
    expect(b.x, `os botões ficam à direita dos filtros a ${px} px`).toBeGreaterThan(p.x + p.width);
    await semRolagemHorizontal(page, `filtros e botões a ${px} px`);
  }
});

test("administrador: o cartão de instalação do app vem por último, depois de todo o painel", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/relatorios");
  await page.getByLabel("Ministério", { exact: true }).selectOption(m.ministerios.X.id);
  await page.getByLabel("Período", { exact: true }).selectOption("ultimos-3-meses");
  await expect(page.getByTestId("equilibrio-escalas")).toBeVisible();
  const estudos = page.getByRole("region", { name: "Estudos, trilhas e quiz", exact: true });
  await expect(estudos).toBeVisible();

  const cartao = page.getByTestId("cartao-instalacao-app");
  await expect(cartao).toBeVisible();
  const topoDoCartao = (await cartao.boundingBox())!.y;
  const faixa = (await page.getByTestId("faixa-de-cartoes").boundingBox())!;
  const equilibrio = (await page.getByTestId("equilibrio-escalas").boundingBox())!;
  const fimDosEstudos = (await estudos.boundingBox())!;
  expect(topoDoCartao, "depois da faixa de cartões").toBeGreaterThan(faixa.y + faixa.height);
  expect(topoDoCartao, "depois do Equilíbrio").toBeGreaterThan(equilibrio.y + equilibrio.height - 2);
  expect(topoDoCartao, "depois dos Estudos").toBeGreaterThan(fimDosEstudos.y + fimDosEstudos.height - 2);
});

test("Resultado do mês: abas e envelope na largura da área, coluna 'Observações' só quando há observação", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/resultado?visao=relatorio`);
  await expect(page.getByRole("heading", { name: "Resultado do mês", level: 1 })).toBeVisible();

  const abas = page.getByRole("navigation", { name: "Visões do resultado" });
  const envelope = page.getByRole("region", { name: "Participações por pessoa no mês", exact: true });
  await expect(envelope).toBeVisible();
  await expect(envelope.getByRole("heading", { name: "Participações por pessoa no mês" })).toBeVisible(); // título dentro do envelope
  const caixaAbas = (await abas.boundingBox())!;
  const caixaEnvelope = (await envelope.boundingBox())!;
  expect(Math.abs(caixaAbas.width - caixaEnvelope.width), "abas e envelope com a largura da área").toBeLessThanOrEqual(2);

  // A coluna "Observações" existe se, e só se, alguma pessoa tem observação (o celular mostra a mesma observação como texto no cartão).
  const comObservacao = await page.locator("ul.md\\:hidden > li p.text-sm").count();
  await expect(envelope.getByRole("columnheader", { name: "Observações" })).toHaveCount(comObservacao > 0 ? 1 : 0);
  await expect(envelope.getByRole("columnheader", { name: "Participações" })).toBeVisible();
  const alinhamento = await envelope.locator("tbody td").first().evaluate((e) => getComputedStyle(e).textAlign);
  expect(alinhamento, "participações à direita").toBe("right");

  // A conferência entra numa moldura igual, na largura da área.
  await page.goto(`/ministerios/${c.ministerioId}/resultado?visao=conferencia`);
  const moldura = page.getByRole("heading", { name: "Regras obrigatórias descumpridas" }).locator("xpath=../..");
  await expect(moldura).toBeVisible();
  const caixaMoldura = (await moldura.boundingBox())!;
  expect(Math.abs((await abas.boundingBox())!.width - caixaMoldura.width), "conferência na largura da área").toBeLessThanOrEqual(2);
});
