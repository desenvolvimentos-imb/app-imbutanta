// Feature 029, "Ver histórico deste item": na gestão de um estudo, o botão abre o histórico já filtrado por aquele item; o filtro de item pode ser removido.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

test("o botão do estudo abre o histórico só daquele item, e o filtro pode ser removido", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto(`/estudos/gerenciar/${m.estudos.X1}`);
  await page.getByRole("link", { name: "Ver histórico deste item" }).click();
  await expect(page).toHaveURL(/\/historico\?.*item_tipo=estudo.*item_id=/);
  await expect(page.getByRole("heading", { name: "Histórico de atividades" })).toBeVisible();
  await expect(page.getByTestId("filtro-de-item")).toBeVisible();
  const lista = page.getByTestId("lista-historico");
  await expect(lista).toContainText(m.titulos.X1);
  await expect(lista).not.toContainText(m.titulos.Y1);

  await page.getByRole("link", { name: "Ver todas as atividades" }).click();
  await expect(page.getByTestId("filtro-de-item")).toHaveCount(0);
});

test("participante comum não chega à tela de gestão, então nunca vê o botão", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/gerenciar/${m.estudos.X1}`);
  await expect(page.getByRole("link", { name: "Ver histórico deste item" })).toHaveCount(0);
});
