// Feature 029, filtros: o filtro vive no endereço (recarregar mantém), combina campos e, sem resultado, a tela diz isso.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

test("filtrar por área e ação pelo formulário mantém o filtro ao recarregar; sem resultado, a tela avisa", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/historico");
  const form = page.getByRole("form", { name: "Filtros do histórico" });
  await form.getByLabel("Área").selectOption("estudos");
  await form.getByLabel("Ação").selectOption("criou");
  await form.getByRole("button", { name: "Filtrar" }).click();
  await expect(page).toHaveURL(/area=estudos/);
  await expect(page).toHaveURL(/acao=criou/);
  await expect(page.getByTestId("lista-historico")).toContainText("criou");
  await page.reload();
  await expect(page.getByRole("form", { name: "Filtros do histórico" }).getByLabel("Área")).toHaveValue("estudos");

  await form.getByLabel("Texto do item").fill("zzz-nao-existe-zzz");
  await form.getByRole("button", { name: "Filtrar" }).click();
  await expect(page.getByText("Nenhuma atividade encontrada")).toBeVisible();
});
