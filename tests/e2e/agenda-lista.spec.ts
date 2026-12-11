// 024, história 1: a lista da Agenda no celular. Eventos e pessoa FICTÍCIOS, criados aqui e apagados no fim.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias, navegacaoPrincipal, semRolagemHorizontal } from "./ajuda/navegacao";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

const limpezas: Array<() => Promise<void>> = [];
test.afterEach(async () => {
  while (limpezas.length) await limpezas.pop()!();
});

test("'Igreja' abre a Agenda, com as abas Agenda e Informativos e cinco destinos na barra", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Agenda");
  await entrarCom(page, pessoa.email);
  const nav = navegacaoPrincipal(page);
  await expect(nav.getByRole("link")).toHaveCount(5);
  await nav.getByRole("link", { name: /Igreja/ }).click();
  await expect(page).toHaveURL(/\/agenda$/);
  await expect(page.getByRole("heading", { level: 1, name: "Agenda" })).toBeVisible();
  const abas = page.getByRole("navigation", { name: /Seções|Abas/ });
  await expect(abas.getByRole("link", { name: "Agenda" })).toHaveAttribute("aria-current", "page");
  await abas.getByRole("link", { name: "Informativos" }).click();
  await expect(page).toHaveURL(/\/informativos$/);
});

test("a lista agrupa por dia, mostra horário, tipo, local e ministério, e marca o cancelado em texto", async ({ page }) => {
  const hoje = await criarEventoDeTeste({ titulo: "Culto de teste hoje", data: dataEmDias(0), tipo: "culto", local: "Templo", horaInicio: "19:00", horaFim: "20:30" });
  const amanha = await criarEventoDeTeste({ titulo: "Reunião de teste amanhã", data: dataEmDias(1), tipo: "reuniao" });
  const cancelado = await criarEventoDeTeste({ titulo: "Evento de teste cancelado", data: dataEmDias(2), cancelada: true });
  limpezas.push(hoje.limpar, amanha.limpar, cancelado.limpar);
  const pessoa = await criarPessoaSemPendencias("Lista");
  await entrarCom(page, pessoa.email);
  await page.goto("/agenda");
  const lista = page.getByTestId("visao-lista");
  await expect(lista.getByRole("heading", { name: "Hoje" })).toBeVisible();
  await expect(lista.getByRole("heading", { name: "Amanhã" })).toBeVisible();
  const cartao = lista.getByTestId("cartao-evento").filter({ hasText: "Culto de teste hoje" });
  await expect(cartao).toContainText("19h às 20h30");
  await expect(cartao).toContainText("Culto");
  await expect(cartao).toContainText("Templo");
  await expect(cartao).toContainText("Igreja toda");
  await expect(lista.getByTestId("cartao-evento").filter({ hasText: "Evento de teste cancelado" })).toContainText("Cancelado");
  await semRolagemHorizontal(page, "lista da agenda");
});

test("'Carregar mais' e 'Anteriores' ampliam a janela", async ({ page }) => {
  const longe = await criarEventoDeTeste({ titulo: "Evento de teste distante", data: dataEmDias(40) });
  const passado = await criarEventoDeTeste({ titulo: "Evento de teste passado", data: dataEmDias(-5) });
  limpezas.push(longe.limpar, passado.limpar);
  const pessoa = await criarPessoaSemPendencias("Janela");
  await entrarCom(page, pessoa.email);
  await page.goto("/agenda");
  const lista = page.getByTestId("visao-lista");
  await expect(lista.getByText("Evento de teste distante")).toHaveCount(0);
  await lista.getByRole("link", { name: "Carregar mais" }).click();
  await expect(lista.getByText("Evento de teste distante")).toBeVisible();
  await lista.getByRole("link", { name: "Anteriores" }).click();
  await expect(lista.getByText("Evento de teste passado")).toBeVisible();
});

test("evento só da liderança não aparece para quem é membro", async ({ page }) => {
  const e = await criarEventoDeTeste({ titulo: "Evento de teste da liderança", data: dataEmDias(1), soLideranca: true });
  limpezas.push(e.limpar);
  const pessoa = await criarPessoaSemPendencias("Membro");
  await entrarCom(page, pessoa.email);
  await page.goto("/agenda");
  await expect(page.getByText("Evento de teste da liderança")).toHaveCount(0);
});
