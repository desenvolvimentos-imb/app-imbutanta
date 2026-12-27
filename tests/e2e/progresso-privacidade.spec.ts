// Feature 017, privacidade (RF-024 a RF-029): "Meus dados" mostra as conclusões, "Limpar meu progresso" pede confirmação e a página
// de privacidade explica. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

test("Meus dados lista o estudo concluído; limpar pede confirmação e cancelar não apaga", async ({ page }) => {
  await entrarCom(page, m.atores.PY.email);
  await page.goto(`/estudos/${m.estudos.G2}`);
  await page.getByTestId("botao-conclusao").click();
  await expect(page.getByTestId("estado-conclusao")).toBeVisible();

  await page.goto("/meus-dados");
  await expect(page.getByRole("heading", { level: 2, name: /Estudos concluídos/ })).toBeVisible();
  await expect(page.getByText(m.titulos.G2).first()).toBeVisible();

  await page.goto("/estudos/meu-progresso/limpar");
  await page.getByRole("link", { name: "Cancelar" }).click();
  await expect(page).toHaveURL(/\/estudos\/meu-progresso/);
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByTestId("resumo-progresso")).toContainText("1 de");

  await page.goto("/estudos/meu-progresso/limpar");
  await page.getByRole("button", { name: "Sim, limpar meu progresso" }).click();
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByTestId("resumo-progresso")).toContainText("0 de");
});

test("a página de privacidade explica o que é guardado e quem vê", async ({ page }) => {
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { name: /Estudos concluídos/ })).toBeVisible();
});
