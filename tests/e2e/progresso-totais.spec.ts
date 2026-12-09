// Feature 017, totais da liderança sem nomes e acesso (RF-018 a RF-020, RF-021 a RF-023). Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

test("quem gerencia vê só totais, sem nomes; o leitor comum não vê totais", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${m.estudos.X2}`);
  await page.getByTestId("botao-conclusao").click();
  await expect(page.getByTestId("estado-conclusao")).toBeVisible();
  await page.context().clearCookies();

  await entrarCom(page, m.atores.LX.email);
  await page.goto(`/estudos/gerenciar/${m.estudos.X2}`);
  await expect(page.getByTestId("totais-conclusao")).toBeVisible();
  await expect(page.getByTestId("totais-conclusao")).not.toContainText(m.atores.PX.email);
  await page.context().clearCookies();

  await entrarCom(page, m.atores.REB.email);
  await page.goto(`/estudos/${m.estudos.X2}`);
  await expect(page.getByTestId("totais-conclusao")).toHaveCount(0);
});

test("estudo sem acesso não aparece em Meu progresso", async ({ page }) => {
  await entrarCom(page, m.atores.PY.email);
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByText(m.titulos.X2)).toHaveCount(0);
});
