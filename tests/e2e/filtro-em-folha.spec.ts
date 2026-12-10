// 021: com muitos ministérios, o filtro de escopo das listas não vira uma pilha de pílulas: é um botão "Ministério: …" que abre uma
// folha com a lista, busca e rolagem só dentro dela. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { criarMinisterio } from "./ajuda/informativos";
import { entrarCom } from "./ajuda/login";

const sufixo = `${Date.now()}`.slice(-8);
const nomes = [1, 2, 3, 4, 5, 6].map((n) => `Filtro Folha ${n} ${sufixo}`);

test.beforeAll(async () => {
  for (const nome of nomes) await criarMinisterio(nome);
});

test("muitos ministérios: um botão abre a folha; a busca filtra; escolher aplica o filtro e fecha", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto("/estudos");
  const nav = page.getByRole("navigation", { name: "Filtrar estudos" });
  const botao = nav.getByRole("button", { name: /^Ministério:/ });
  await expect(botao).toContainText("Todos");
  await expect(botao).toHaveAttribute("aria-expanded", "false");
  // fechada, as opções não estão na tela nem para o leitor de tela
  await expect(nav.getByRole("link", { name: nomes[2] })).toHaveCount(0);

  await botao.click();
  await expect(botao).toHaveAttribute("aria-expanded", "true");
  const busca = nav.getByRole("searchbox", { name: "Buscar ministério" });
  await expect(busca).toBeFocused();
  await busca.fill(`filtro folha 3 ${sufixo}`);
  await expect(nav.getByRole("link")).toHaveCount(1);
  await nav.getByRole("link", { name: nomes[2] }).click();

  await expect(page).toHaveURL(/[?&]f=/);
  await expect(page.getByRole("navigation", { name: "Filtrar estudos" }).getByRole("button", { name: /^Ministério:/ })).toContainText(nomes[2]);
  await expect(page.getByRole("navigation", { name: "Filtrar estudos" }).getByRole("link", { name: nomes[2] })).toHaveCount(0); // fechou
});

test("Esc fecha a folha e devolve o foco ao botão; sem rolagem horizontal da página", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await page.goto("/informativos");
  const nav = page.getByRole("navigation", { name: "Filtrar informativos" });
  const botao = nav.getByRole("button", { name: /^Ministério:/ });
  await botao.click();
  await expect(nav.getByRole("link", { name: nomes[0] })).toBeVisible();
  const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(largura[0]).toBeLessThanOrEqual(largura[1]);
  await page.keyboard.press("Escape");
  await expect(botao).toHaveAttribute("aria-expanded", "false");
  await expect(botao).toBeFocused();
});
