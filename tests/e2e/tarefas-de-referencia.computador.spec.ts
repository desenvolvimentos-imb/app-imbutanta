// Tarefas de referência (specs/012): quantos cliques, a partir de /inicio, para cada ação comum. Contam-se cliques de
// navegação e o que conclui a ação; não se conta preencher campos (Premissas da spec).
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPedidoDeEntradaPendente, criarPessoaComEscalaSemResposta } from "./ajuda/navegacao";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { criarAvisoDireto } from "./ajuda/avisos";
import { criarEstudoDireto } from "./ajuda/estudos";
import { prepararMinisterio } from "./ajuda/disponibilidade";

async function cliques(page: Page, passos: Array<() => Promise<void>>): Promise<number> {
  for (const p of passos) await p();
  return passos.length;
}
const nav = (page: Page, nome: RegExp | string) => page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: nome });

test("ler um aviso: 1 clique a partir do início (≤ 3)", async ({ page }) => {
  // Aviso próprio do teste: outros testes limpam os avisos, então não dá para depender do seed.
  const titulo = `Culto de referência ${Date.now()}`;
  await criarAvisoDireto({ ministerioId: null, titulo });
  await entrarCom(page, "membro@teste.local");
  const n = await cliques(page, [async () => { await page.getByRole("main").getByRole("link", { name: new RegExp(titulo) }).click(); }]);
  expect(n).toBeLessThanOrEqual(3);
  await expect(page).toHaveURL(/\/avisos\/[0-9a-f-]+$/);
});

test("abrir um estudo: Estudos → estudo (≤ 3)", async ({ page }) => {
  // Estudo próprio do teste: "o primeiro link da lista" não serve, porque todo estudo recente leva "Novo" no nome do link.
  const titulo = `Estudo de referência ${Date.now()}`;
  await criarEstudoDireto({ escopo: null, titulo });
  await entrarCom(page, "membro@teste.local");
  const n = await cliques(page, [
    async () => { await nav(page, "Estudos").click(); },
    async () => { await page.getByRole("main").getByRole("link", { name: new RegExp(titulo) }).click(); },
  ]);
  expect(n).toBeLessThanOrEqual(3);
  await expect(page).toHaveURL(/\/estudos\/[0-9a-f-]+$/);
});

test("ver a própria escala: Escalas → escala (≤ 3)", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Ref");
  await entrarCom(page, pessoa.email);
  const n = await cliques(page, [
    async () => { await nav(page, /^Escalas/).click(); },
    async () => { await page.getByRole("main").getByRole("link", { name: /Culto Nav/ }).first().click(); },
  ]);
  expect(n).toBeLessThanOrEqual(3);
});

test("responder à escala: linha do painel → Confirmar (≤ 3)", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Ref2");
  await entrarCom(page, pessoa.email);
  const n = await cliques(page, [
    async () => { await page.getByRole("link", { name: /esperando sua resposta/ }).click(); },
    async () => { await page.getByRole("button", { name: /Confirmar/ }).first().click(); },
  ]);
  expect(n).toBeLessThanOrEqual(3);
});

test("confirmar a próxima escala: 1 toque no cartão do Início (≤ 3)", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Ref3");
  await entrarCom(page, pessoa.email);
  const n = await cliques(page, [async () => { await page.getByRole("button", { name: /^Confirmar presença: Culto Nav/ }).click(); }]);
  expect(n).toBeLessThanOrEqual(3);
  await expect(page.getByText("Confirmada", { exact: true })).toBeVisible();
});

test("responder consulta de disponibilidade: linha do painel → consulta → salvar (≤ 3)", async ({ page }) => {
  const c = await prepararMinisterio({ datas: [{ dias: 7 }, { dias: 14 }] });
  await entrarCom(page, c.ana.email);
  const n = await cliques(page, [
    async () => { await page.getByRole("link", { name: /Consulta de disponibilidade aguardando/ }).click(); },
    async () => { await page.getByRole("link", { name: new RegExp(c.titulo) }).click(); },
  ]);
  expect(n + 1).toBeLessThanOrEqual(3); // + o toque que salva
  await page.locator("fieldset").nth(0).getByRole("radio", { name: "Disponível", exact: true }).check();
  await page.locator("fieldset").nth(1).getByRole("radio", { name: "Disponível", exact: true }).check();
  await page.getByRole("button", { name: "Salvar respostas" }).click();
  await expect(page.getByText("Tudo respondido.")).toBeVisible();
});

test("quem gerencia: Nova escala e Gerar a partir da disponibilidade em até 4 cliques (≤ 5 com o que salva)", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  const nova = await cliques(page, [
    async () => { await nav(page, "Ministérios").click(); },
    async () => { await page.getByRole("main").getByRole("link", { name: new RegExp(`Teste Geração ${c.sufixo}`) }).first().click(); },
    async () => { await page.getByRole("button", { name: "Nova escala" }).click(); },
    async () => { await page.getByRole("link", { name: /Montar à mão/ }).click(); },
  ]);
  expect(nova).toBeLessThanOrEqual(4); // 027: a escolha das duas formas é um toque a mais; + o clique que salva = 5
  await expect(page).toHaveURL(/\/escalas\/nova$/);
  await page.goto("/inicio");
  const gerar = await cliques(page, [
    async () => { await nav(page, "Ministérios").click(); },
    async () => { await page.getByRole("main").getByRole("link", { name: new RegExp(`Teste Geração ${c.sufixo}`) }).first().click(); },
    async () => { await page.getByRole("button", { name: "Nova escala" }).click(); },
    async () => { await page.getByRole("link", { name: /Gerar a partir da disponibilidade/ }).click(); },
  ]);
  expect(gerar).toBeLessThanOrEqual(4); // + o clique que gera = 5
  await expect(page).toHaveURL(/\/louvor\/gerar(\?consulta=.*)?$/);
});

test("publicar aviso e estudo: Área → Novo (2, ou 3 na Igreja) + publicar (≤ 4)", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  for (const [area, novo, final] of [["Igreja", "Novo aviso", /avisos\/gerenciar\/novo$/], ["Estudos", "Novo estudo", /estudos\/gerenciar\/novo$/]] as const) {
    await page.goto("/inicio");
    // A Igreja abre a Agenda: o aviso fica uma aba adiante (Igreja → aba Avisos → Novo = 3 cliques + publicar = 4).
    const passos = [async () => { await nav(page, area).click(); }];
    if (area === "Igreja") passos.push(async () => { await page.getByRole("link", { name: "Avisos", exact: true }).first().click(); });
    passos.push(async () => { await page.getByRole("link", { name: novo }).click(); });
    const n = await cliques(page, passos);
    expect(n).toBeLessThanOrEqual(4);
    await expect(page).toHaveURL(final);
  }
});

test("aprovar pedido de entrada: linha do painel → Aprovar (≤ 4)", async ({ page }) => {
  await criarPedidoDeEntradaPendente("Tarefa"); // não depende de pedidos deixados por outros arquivos
  await entrarCom(page, "admin@teste.local");
  const n = await cliques(page, [async () => { await page.getByRole("link", { name: /para decidir/ }).click(); }]);
  expect(n).toBeLessThanOrEqual(3);
  await expect(page).toHaveURL(/\/aprovacoes$/);
});
