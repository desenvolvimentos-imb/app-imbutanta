// 028 (história 3, RF-007 e RF-008), celular: a Agenda e o Resultado do mês têm a mesma navegação de mês. O nome do mês fica numa linha
// e, abaixo, os botões "Mês anterior" e "Próximo mês" (e o "Hoje", só quando o mês exibido não é o atual). Dados do seed e pessoas fictícias.
import { expect, test } from "@playwright/test";
import { opcaoAtual } from "./ajuda/filtro";
import { entrarCom } from "./ajuda/login";
import { conferirNomeAcimaDosBotoes } from "./ajuda/navegacao-de-mes";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

const LOUVOR = "22222222-2222-2222-2222-222222222201"; // seed

test("Agenda: 'Hoje' só aparece fora do mês atual; o nome do mês fica acima dos botões", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("NavMes");
  await entrarCom(page, pessoa.email);
  await page.goto("/agenda");
  await page.getByRole("button", { name: "Mês" }).click();
  const nav = page.getByRole("navigation", { name: "Mês", exact: true });
  const nome = nav.getByRole("heading", { level: 2 });

  // Mês atual: sem "Hoje".
  await expect(nav.getByRole("link", { name: "Mês anterior" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveCount(0);
  await conferirNomeAcimaDosBotoes(nav);
  const mesAtual = (await nome.textContent())!.trim();

  // Outro mês: com "Hoje", numa linha abaixo dos botões.
  await nav.getByRole("link", { name: "Próximo mês" }).click();
  await expect(page).toHaveURL(/mes=\d{4}-\d{2}/);
  await expect(nav.getByRole("link", { name: "Hoje" })).toBeVisible();
  await expect(nome).not.toHaveText(mesAtual);
  await conferirNomeAcimaDosBotoes(nav);
  await semRolagemHorizontal(page, "agenda em outro mês (celular)");

  // "Hoje" volta ao mês atual e some.
  await nav.getByRole("link", { name: "Hoje" }).click();
  await expect(nome).toHaveText(mesAtual);
  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveCount(0);
});

test("Agenda: o filtro escolhido vale nos três endereços (anterior, próximo e Hoje)", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("NavMesFiltro");
  await entrarCom(page, pessoa.email);
  await page.goto("/agenda?filtro=igreja");
  await page.getByRole("button", { name: "Mês" }).click();
  const nav = page.getByRole("navigation", { name: "Mês", exact: true });
  await expect(nav.getByRole("link", { name: "Mês anterior" })).toHaveAttribute("href", /filtro=igreja/);
  await expect(nav.getByRole("link", { name: "Próximo mês" })).toHaveAttribute("href", /filtro=igreja/);

  await nav.getByRole("link", { name: "Mês anterior" }).click();
  await expect(page).toHaveURL(/filtro=igreja/);
  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveAttribute("href", /filtro=igreja/);
  expect(await opcaoAtual(page, "Filtrar a agenda por ministério")).toBe("Igreja toda");
});

test("Resultado do mês: mesma navegação, com 'Hoje' fora do mês atual e o campo de mês para saltar para um mês distante", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto(`/ministerios/${LOUVOR}/resultado?visao=relatorio`);
  const nav = page.getByRole("navigation", { name: "Mês do resultado" });
  const nome = nav.getByRole("heading", { level: 2 });

  await expect(nav.getByRole("link", { name: "Mês anterior" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveCount(0);
  await conferirNomeAcimaDosBotoes(nav);
  const mesAtual = (await nome.textContent())!.trim();

  await nav.getByRole("link", { name: "Próximo mês" }).click();
  await expect(page).toHaveURL(/visao=relatorio.*mes=\d{4}-\d{2}|mes=\d{4}-\d{2}.*visao=relatorio/); // a visão escolhida continua
  await expect(nav.getByRole("link", { name: "Hoje" })).toBeVisible();
  await expect(nome).not.toHaveText(mesAtual);
  await conferirNomeAcimaDosBotoes(nav);

  // O campo "Mês" é o atalho para um mês distante.
  await page.getByLabel("Mês", { exact: true }).fill("2031-03");
  await page.getByRole("button", { name: "Ver o mês" }).click();
  await expect(page).toHaveURL(/mes=2031-03/);
  await expect(page).toHaveURL(/visao=relatorio/);
  await expect(nome).toHaveText(/março de 2031/i);
  await expect(nav.getByRole("link", { name: "Hoje" })).toBeVisible();

  await nav.getByRole("link", { name: "Hoje" }).click();
  await expect(nome).toHaveText(mesAtual);
  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveCount(0);
  await semRolagemHorizontal(page, "resultado do mês (celular)");
});
