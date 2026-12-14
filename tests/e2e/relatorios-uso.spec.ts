// Feature 020, uso no celular: abrir em 2 toques, trocar o período sem recarregar, equilíbrio em ordem alfabética, planilha e impressão sem nomes, falha que mantém a tela.
// Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { abrirMenuDaPessoa, semRolagemHorizontal } from "./ajuda/navegacao";
import { criarEscalasDeRelatorio, nomesDasPessoas } from "./ajuda/relatorios";
import { semViolacoes } from "./ajuda/notificacoes-acessibilidade";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
  await criarEscalasDeRelatorio(m);
});

async function abrirRelatorio(page: import("@playwright/test").Page) {
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/inicio");
  await abrirMenuDaPessoa(page); // toque 1
  await page.getByRole("link", { name: "Relatórios" }).click(); // toque 2
  await expect(page.getByRole("heading", { name: "Relatórios" })).toBeVisible();
  await expect(page.getByText("Escalas publicadas").first()).toBeVisible();
}

test("em 2 toques: números com fórmula, pendências, equilíbrio alfabético e troca de período sem recarregar", async ({ page }) => {
  await abrirRelatorio(page);
  await page.getByLabel("Período", { exact: true }).selectOption("ultimos-3-meses");
  await expect(page.getByText("Atualizando os números…")).toHaveCount(0);
  // "Como foi calculado": no celular a frase aparece sempre (no computador fica recolhida num <details>, que o spec .computador abre); o texto também existe,
  // escondido, na outra versão, por isso procuramos só o que está visível.
  await expect(page.getByText("vagas preenchidas ÷ vagas totais das escalas publicadas").filter({ visible: true }).first()).toBeVisible();

  // Pendências: a escala de daqui a 3 dias tem vaga vazia e pessoa sem resposta, com atalho para ela.
  await expect(page.getByRole("link", { name: "Culto em 3 dias (teste)" }).first()).toBeVisible();

  // Equilíbrio das escalas: só nome e vezes, em ordem alfabética.
  const equilibrio = page.getByTestId("equilibrio-escalas");
  await expect(equilibrio).toBeVisible();
  const itens = await equilibrio.getByRole("listitem").locator("span:first-child").allTextContents();
  expect(itens.length).toBeGreaterThan(2);
  expect(itens).toEqual([...itens].sort((a, b) => a.localeCompare(b, "pt-BR")));
  await expect(equilibrio).not.toContainText(/recus|falt|mais dispon|menos dispon/i);

  // Trocar o período não recarrega a página (a marca no `window` sobrevive).
  await page.evaluate(() => ((window as unknown as { marca: string }).marca = "mesma-pagina"));
  await page.getByLabel("Período", { exact: true }).selectOption("mes-passado");
  await expect(page.getByText(/Período:/)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { marca?: string }).marca)).toBe("mesma-pagina");

  await semRolagemHorizontal(page, "relatórios no celular");
});

test("a escolha é lembrada no aparelho", async ({ page }) => {
  await abrirRelatorio(page);
  await page.getByLabel("Período", { exact: true }).selectOption("mes-passado");
  await page.reload();
  await expect(page.getByLabel("Período", { exact: true })).toHaveValue("mes-passado");
});

test("período personalizado com mais de 12 meses é recusado com o limite", async ({ page }) => {
  await abrirRelatorio(page);
  await page.getByLabel("Período", { exact: true }).selectOption("personalizado");
  await page.getByLabel("De", { exact: true }).fill("2024-01-01");
  await page.getByLabel("Até", { exact: true }).fill("2026-12-31");
  await expect(page.getByRole("alert").filter({ hasText: "12 meses" })).toBeVisible();
});

test("planilha e impressão: só números, sem nomes e sem a lista de equilíbrio", async ({ page }) => {
  await abrirRelatorio(page);
  const consulta = `escopo=${m.ministerios.X.id}&periodo=ultimos-3-meses`;

  const csv = await (await page.request.get(`/relatorios/planilha?${consulta}`)).text();
  expect(csv).toContain("Percentual preenchido");
  expect(csv).toContain("Culto em 3 dias (teste)");
  for (const nome of nomesDasPessoas(m)) expect(csv, nome).not.toContain(nome);
  expect(csv.toLowerCase()).not.toContain("equilíbrio");

  await page.goto(`/relatorios/imprimir?${consulta}`);
  await expect(page.getByRole("heading", { name: "Relatório para a liderança" })).toBeVisible();
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.getByTestId("equilibrio-escalas")).toHaveCount(0);
  const corpo = await page.locator("body").innerText();
  for (const nome of nomesDasPessoas(m)) expect(corpo, nome).not.toContain(nome);
});

test("falha na consulta: mensagem, a tela anterior fica e dá para tentar de novo", async ({ page }) => {
  await abrirRelatorio(page);
  let falhar = true;
  await page.route("**/relatorios/dados**", (rota) => (falhar ? rota.fulfill({ status: 500, body: "{}" }) : rota.continue()));
  await page.getByLabel("Período", { exact: true }).selectOption("mes-passado");
  await expect(page.getByRole("alert").filter({ hasText: "Não foi possível carregar o relatório" })).toBeVisible();
  await expect(page.getByText("Escalas publicadas").first()).toBeVisible(); // o que já estava na tela continua
  falhar = false;
  await page.getByRole("button", { name: "Tentar de novo" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Não foi possível carregar o relatório" })).toHaveCount(0);
});

test("axe sem violações", async ({ page }) => {
  await abrirRelatorio(page);
  await expect(page.getByTestId("equilibrio-escalas")).toBeVisible();
  await semViolacoes(page, "/relatorios");
});
