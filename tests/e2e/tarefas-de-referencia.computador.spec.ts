// Tarefas de referência (specs/012): quantos cliques, a partir de /inicio, para cada ação comum. Contam-se cliques de
// navegação e o que conclui a ação; não se conta preencher campos (Premissas da spec).
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPedidoDeEntradaPendente, criarPessoaComEscalaSemResposta } from "./ajuda/navegacao";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { criarInformativoDireto } from "./ajuda/informativos";

async function cliques(page: Page, passos: Array<() => Promise<void>>): Promise<number> {
  for (const p of passos) await p();
  return passos.length;
}
const nav = (page: Page, nome: RegExp | string) => page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: nome });

test("ler um informativo: 1 clique a partir do início (≤ 3)", async ({ page }) => {
  // Informativo próprio do teste: outros testes limpam os informativos, então não dá para depender do seed.
  const titulo = `Culto de referência ${Date.now()}`;
  await criarInformativoDireto({ ministerioId: null, titulo });
  await entrarCom(page, "membro@teste.local");
  const n = await cliques(page, [async () => { await page.getByRole("main").getByRole("link", { name: new RegExp(titulo) }).click(); }]);
  expect(n).toBeLessThanOrEqual(3);
  await expect(page).toHaveURL(/\/informativos\/[0-9a-f-]+$/);
});

test("abrir um estudo: Estudos → estudo (≤ 3)", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  const n = await cliques(page, [
    async () => { await nav(page, "Estudos").click(); },
    async () => { await page.getByRole("main").getByRole("link").filter({ hasNotText: /Arquivados|Gerenciar|Novo/ }).first().click(); },
  ]);
  expect(n).toBeLessThanOrEqual(3);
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

test("quem gerencia: Nova escala em 3 cliques e Gerar escalas em 3 (≤ 4)", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  const nova = await cliques(page, [
    async () => { await nav(page, "Ministérios").click(); },
    async () => { await page.getByRole("main").getByRole("link", { name: new RegExp(`Teste Geração ${c.sufixo}`) }).first().click(); },
    async () => { await page.getByRole("link", { name: /Nova escala/ }).click(); },
  ]);
  expect(nova).toBeLessThanOrEqual(3); // + o clique que salva = 4
  await expect(page).toHaveURL(/\/escalas\/nova$/);
  await page.goto("/inicio");
  const gerar = await cliques(page, [
    async () => { await nav(page, "Ministérios").click(); },
    async () => { await page.getByRole("main").getByRole("link", { name: new RegExp(`Teste Geração ${c.sufixo}`) }).first().click(); },
    async () => { await page.getByRole("link", { name: /Gerar escalas/ }).click(); },
  ]);
  expect(gerar).toBeLessThanOrEqual(3); // + o clique que gera = 4
  await expect(page).toHaveURL(/\/louvor\/gerar$/);
});

test("publicar informativo e estudo: Área → Novo (2) + publicar = 3 (≤ 4)", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  for (const [area, novo, final] of [["Informativos", "Novo informativo", /informativos\/gerenciar\/novo$/], ["Estudos", "Novo estudo", /estudos\/gerenciar\/novo$/]] as const) {
    await page.goto("/inicio");
    const n = await cliques(page, [async () => { await nav(page, area).click(); }, async () => { await page.getByRole("link", { name: novo }).click(); }]);
    expect(n).toBeLessThanOrEqual(3);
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
