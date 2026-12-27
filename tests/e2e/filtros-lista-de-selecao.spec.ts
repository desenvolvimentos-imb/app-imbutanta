// 028, História 1: todo filtro de dados é uma lista de seleção (<select> nativo). A opção atual aparece escolhida, escolher outra
// muda a lista e o endereço, recarregar mantém, valor inválido na URL cai em "Todos" sem erro, e as abas e o alternador da Agenda
// continuam como estavam. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { escolherFiltro, filtro, opcaoAtual, opcoesDoFiltro, mostrarFiltros } from "./ajuda/filtro";
import { limparAvisos, montarMatriz, type Matriz } from "./ajuda/avisos";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { pessoaComNotificacoes } from "./ajuda/notificacoes-acessibilidade";
import { criarMinisterioGrande, type MinisterioGrande } from "./ajuda/ministerio-grande";

let avisos: Matriz;
let estudos: MatrizEstudos;
let grande: MinisterioGrande;

test.beforeAll(async () => {
  await limparAvisos();
  await limparEstudos();
  avisos = await montarMatriz();
  estudos = await montarMatrizEstudos();
  grande = await criarMinisterioGrande(25);
});

test("Avisos: o combobox 'Ministério' mostra a opção atual; escolher outra muda a lista e o endereço; recarregar mantém", async ({ page }) => {
  const nome = "Filtrar avisos por ministério";
  await entrarCom(page, avisos.atores.PX.email);
  await page.goto("/avisos");

  await expect(page.getByRole("combobox", { name: "Ministério" })).toBeVisible(); // o rótulo visível também nomeia o campo
  expect(await opcaoAtual(page, nome)).toBe("Todos");
  expect(await opcoesDoFiltro(page, nome)).toEqual(["Todos", "Gerais", avisos.ministerios.X.nome]);
  await expect(page.getByText(avisos.titulos.X2)).toBeVisible();

  await escolherFiltro(page, nome, "Gerais");
  await expect(page).toHaveURL(/\/avisos\?f=gerais$/);
  expect(await opcaoAtual(page, nome)).toBe("Gerais");
  await expect(page.getByText(avisos.titulos.G2)).toBeVisible();
  await expect(page.getByText(avisos.titulos.X2)).toHaveCount(0);

  await page.reload();
  expect(await opcaoAtual(page, nome)).toBe("Gerais");
  await expect(page.getByText(avisos.titulos.X2)).toHaveCount(0);

  await escolherFiltro(page, nome, avisos.ministerios.X.nome);
  await expect(page).toHaveURL(new RegExp(`f=${avisos.ministerios.X.id}`));
  expect(await opcaoAtual(page, nome)).toBe(avisos.ministerios.X.nome);
  await expect(page.getByText(avisos.titulos.X2)).toBeVisible();
  await expect(page.getByText(avisos.titulos.G2)).toHaveCount(0);
});

test("Avisos: valor inválido em ?f= cai em 'Todos', sem erro", async ({ page }) => {
  await entrarCom(page, avisos.atores.PX.email);
  const resposta = await page.goto("/avisos?f=isto-nao-existe");
  expect(resposta?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Avisos" })).toBeVisible();
  expect(await opcaoAtual(page, "Filtrar avisos por ministério")).toBe("Todos");
  await expect(page.getByText(avisos.titulos.G2)).toBeVisible();
  await expect(page.getByText(avisos.titulos.X2)).toBeVisible();
});

test("Estudos: o combobox 'Ministério' mostra a opção atual; escolher outra muda a lista e o endereço; recarregar mantém", async ({ page }) => {
  const nome = "Filtrar estudos por ministério";
  await entrarCom(page, estudos.atores.PX.email);
  await page.goto("/estudos");
  await mostrarFiltros(page);

  await expect(page.getByRole("combobox", { name: "Ministério" })).toBeVisible();
  expect(await opcaoAtual(page, nome)).toBe("Todos");
  expect(await opcoesDoFiltro(page, nome)).toEqual(["Todos", "Da igreja", estudos.ministerios.X.nome]);
  await expect(page.getByText(estudos.titulos.X2)).toBeVisible();

  await escolherFiltro(page, nome, "Da igreja");
  await expect(page).toHaveURL(/f=igreja/);
  expect(await opcaoAtual(page, nome)).toBe("Da igreja");
  await expect(page.getByText(estudos.titulos.G2)).toBeVisible();
  await expect(page.getByText(estudos.titulos.X2)).toHaveCount(0);

  await page.reload();
  expect(await opcaoAtual(page, nome)).toBe("Da igreja");
  await expect(page.getByText(estudos.titulos.X2)).toHaveCount(0);

  await escolherFiltro(page, nome, estudos.ministerios.X.nome);
  await expect(page).toHaveURL(new RegExp(`f=${estudos.ministerios.X.id}`));
  expect(await opcaoAtual(page, nome)).toBe(estudos.ministerios.X.nome);
  await expect(page.getByText(estudos.titulos.X2)).toBeVisible();
  await expect(page.getByText(estudos.titulos.G2)).toHaveCount(0);
});

test("Estudos: valores inválidos em ?f= e ?c= caem em 'Todos', sem erro; o filtro de conclusão combina com o de ministério", async ({ page }) => {
  await entrarCom(page, estudos.atores.PX.email);
  const resposta = await page.goto("/estudos?f=isto-nao-existe&c=qualquer");
  expect(resposta?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Estudos" })).toBeVisible();
  expect(await opcaoAtual(page, "Filtrar estudos por ministério")).toBe("Todos");
  expect(await opcaoAtual(page, "Filtrar por conclusão")).toBe("Todos");
  await expect(page.getByText(estudos.titulos.G2)).toBeVisible();

  await escolherFiltro(page, "Filtrar estudos por ministério", "Da igreja");
  await escolherFiltro(page, "Filtrar por conclusão", "Não concluídos");
  await expect(page).toHaveURL(/f=igreja/);
  await expect(page).toHaveURL(/c=nao/);
  expect(await opcaoAtual(page, "Filtrar estudos por ministério")).toBe("Da igreja");
  expect(await opcaoAtual(page, "Filtrar por conclusão")).toBe("Não concluídos");
});

test("Notificações: escolher 'Não lidas' leva a ?filtro=nao_lidos; voltar a 'Todas' limpa o endereço", async ({ page }) => {
  const nome = "Mostrar notificações";
  const pessoa = await pessoaComNotificacoes("SeletorNotif");
  await entrarCom(page, pessoa.email);
  await page.goto("/notificacoes");
  expect(await opcoesDoFiltro(page, nome)).toEqual(["Todas", "Não lidas"]);
  expect(await opcaoAtual(page, nome)).toBe("Todas");

  await escolherFiltro(page, nome, "Não lidas");
  await expect(page).toHaveURL(/\/notificacoes\?filtro=nao_lidos$/);
  expect(await opcaoAtual(page, nome)).toBe("Não lidas");
  await page.reload();
  expect(await opcaoAtual(page, nome)).toBe("Não lidas");

  await escolherFiltro(page, nome, "Todas");
  await expect(page).toHaveURL(/\/notificacoes$/);
  expect(await opcaoAtual(page, nome)).toBe("Todas");
});

test("Equipe: 'Filtrar por papel' filtra a lista no próprio navegador, sem mudar o endereço", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${grande.id}/equipe`);
  const lista = page.getByRole("list", { name: "Equipe" });
  const antes = page.url();

  expect(await opcaoAtual(page, "Filtrar por papel")).toBe("Todos");
  expect(await opcoesDoFiltro(page, "Filtrar por papel")).toContain("Líderes");
  await expect(lista.getByRole("listitem")).toHaveCount(20);

  await filtro(page, "Filtrar por papel").selectOption({ label: "Líderes" });
  expect(await opcaoAtual(page, "Filtrar por papel")).toBe("Líderes");
  await expect(lista.getByRole("listitem")).toHaveCount(3); // Lucas + 2 líderes de teste
  expect(page.url()).toBe(antes);

  await filtro(page, "Filtrar por papel").selectOption({ label: "Todos" });
  await expect(lista.getByRole("listitem")).toHaveCount(20);
});

test("Usuários: 'Filtrar por papel' mostra só os administradores entre os aprovados", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto("/usuarios");
  const secao = page.getByRole("region").filter({ has: page.getByRole("heading", { level: 2, name: /^Aprovados/ }) });
  const campo = secao.getByRole("combobox", { name: "Filtrar por papel" });
  const itens = secao.getByRole("list", { name: "Aprovados" }).getByRole("listitem");
  await expect(campo).toBeVisible();
  expect((await campo.locator("option").allTextContents()).map((t) => t.trim())).toEqual(["Todos", "Administradores"]);
  const todos = await itens.count();

  await campo.selectOption({ label: "Administradores" });
  await expect(itens.first()).toContainText("Administrador");
  await expect(itens.filter({ hasNotText: "Administrador" })).toHaveCount(0);
  expect(await itens.count()).toBeLessThanOrEqual(todos);

  await campo.selectOption({ label: "Todos" });
  await expect(itens).toHaveCount(todos);
});

test("abas e alternadores continuam: Agenda com 'Lista' e 'Mês', abas de seção e o filtro de ministério juntos", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("SeletorAgenda");
  await entrarCom(page, pessoa.email);
  await page.goto("/agenda");

  // O filtro da Agenda também é uma lista de seleção; o alternador Lista/Mês segue sendo um par de botões.
  expect(await opcaoAtual(page, "Filtrar a agenda por ministério")).toBe("Todos");
  expect(await opcoesDoFiltro(page, "Filtrar a agenda por ministério")).toEqual(expect.arrayContaining(["Todos", "Meus ministérios", "Igreja toda"]));
  await expect(page.getByRole("button", { name: "Lista" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mês" })).toBeVisible();

  await page.getByRole("button", { name: "Mês" }).click();
  await expect(page.getByRole("button", { name: "Mês" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("visao-mes")).toBeVisible();
  await escolherFiltro(page, "Filtrar a agenda por ministério", "Igreja toda");
  await expect(page).toHaveURL(/filtro=igreja/);
  expect(await opcaoAtual(page, "Filtrar a agenda por ministério")).toBe("Igreja toda");
  await expect(page.getByTestId("visao-mes")).toBeVisible(); // a visão escolhida não se perde ao filtrar

  const abas = page.getByRole("navigation", { name: /Seções|Abas/ });
  await expect(abas.getByRole("link", { name: "Agenda" })).toHaveAttribute("aria-current", "page");
  await abas.getByRole("link", { name: "Avisos" }).click();
  await expect(page).toHaveURL(/\/avisos$/);
  await expect(page.getByRole("combobox", { name: "Filtrar avisos por ministério" })).toBeVisible();
});
