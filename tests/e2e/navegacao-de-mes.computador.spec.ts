// 028 (história 3, RF-007 e RF-008), computador (1280 px): "anterior", o nome do mês e "próximo" na mesma linha, com "Hoje" junto quando o
// mês exibido não é o atual. Agenda e Resultado do mês. Dados do seed e pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { conferirUmaLinha } from "./ajuda/navegacao-de-mes";
import { criarPessoaSemPendencias, semRolagemHorizontal } from "./ajuda/navegacao";

const LOUVOR = "22222222-2222-2222-2222-222222222201"; // seed

test("Agenda: tudo numa linha; 'Hoje' só fora do mês atual", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("NavMesPc");
  await entrarCom(page, pessoa.email);
  await page.goto("/agenda");
  await expect(page.getByTestId("visao-mes")).toBeVisible(); // no computador o mês é a visão padrão
  const nav = page.getByRole("navigation", { name: "Mês", exact: true });
  const nome = nav.getByRole("heading", { level: 2 });

  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveCount(0);
  await conferirUmaLinha(nav);
  const mesAtual = (await nome.textContent())!.trim();

  await nav.getByRole("link", { name: "Próximo mês" }).click();
  await expect(page).toHaveURL(/mes=\d{4}-\d{2}/);
  await expect(nav.getByRole("link", { name: "Hoje" })).toBeVisible();
  await expect(nome).not.toHaveText(mesAtual);
  await conferirUmaLinha(nav);

  await nav.getByRole("link", { name: "Hoje" }).click();
  await expect(nome).toHaveText(mesAtual);
  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveCount(0);
  await semRolagemHorizontal(page, "agenda (computador)");
});

test("Agenda: o filtro escolhido continua ao trocar de mês", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("NavMesPcFiltro");
  await entrarCom(page, pessoa.email);
  await page.goto("/agenda?filtro=igreja");
  const nav = page.getByRole("navigation", { name: "Mês", exact: true });
  await nav.getByRole("link", { name: "Próximo mês" }).click();
  await expect(page).toHaveURL(/filtro=igreja/);
  await expect(page).toHaveURL(/mes=\d{4}-\d{2}/);
  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveAttribute("href", /filtro=igreja/);
});

test("Resultado do mês: tudo numa linha, 'Hoje' fora do mês atual e salto para um mês distante", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto(`/ministerios/${LOUVOR}/resultado`);
  const nav = page.getByRole("navigation", { name: "Mês do resultado" });
  const nome = nav.getByRole("heading", { level: 2 });

  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveCount(0);
  await conferirUmaLinha(nav);
  const mesAtual = (await nome.textContent())!.trim();

  await nav.getByRole("link", { name: "Mês anterior" }).click();
  await expect(page).toHaveURL(/mes=\d{4}-\d{2}/);
  await expect(nav.getByRole("link", { name: "Hoje" })).toBeVisible();
  await conferirUmaLinha(nav);

  await page.getByLabel("Mês", { exact: true }).fill("2031-03");
  await page.getByRole("button", { name: "Ver o mês" }).click();
  await expect(page).toHaveURL(/mes=2031-03/);
  await expect(nome).toHaveText(/março de 2031/i);

  await nav.getByRole("link", { name: "Hoje" }).click();
  await expect(nome).toHaveText(mesAtual);
  await expect(nav.getByRole("link", { name: "Hoje" })).toHaveCount(0);
});
