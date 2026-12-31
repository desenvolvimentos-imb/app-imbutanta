// 028 (história 3, RF-007 e RF-008), celular: a Agenda e o Participações do mês têm a mesma navegação de mês. O nome do mês fica numa linha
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

test("Participações do mês: mesma navegação, com 'Hoje' fora do mês atual", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto(`/ministerios/${LOUVOR}/resultado`);
  const nav = page.getByRole("navigation", { name: "Mês das participações" });
  const nome = nav.getByRole("heading", { level: 2 });

  await expect(nav.getByRole("link", { name: "Mês anterior" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveCount(0);
  await conferirNomeAcimaDosBotoes(nav);
  const mesAtual = (await nome.textContent())!.trim();

  await nav.getByRole("link", { name: "Próximo mês" }).click();
  await expect(page).toHaveURL(/mes=\d{4}-\d{2}/);
  await expect(nome).not.toHaveText(mesAtual);
  await conferirNomeAcimaDosBotoes(nav);
  await nav.getByRole("link", { name: "Hoje" }).click();
  await expect(nome).toHaveText(mesAtual);
  await semRolagemHorizontal(page, "participações do mês (celular)");
});
