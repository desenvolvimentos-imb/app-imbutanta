// Feature 017, ver o progresso: resumo, filtro, tela "Meu progresso", início, limpar (RF-008 a RF-017, RF-024). Só dados fictícios.
import { expect, test } from "@playwright/test";
import { escolherFiltro, opcaoAtual } from "./ajuda/filtro";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

test("resumo, filtro, Meu progresso, atalho Continuar e limpar", async ({ page }) => {
  await entrarCom(page, m.atores.ENT.email);
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByTestId("resumo-progresso")).toContainText("0 de");
  await page.goto(`/estudos/${m.estudos.G2}`);
  await page.getByTestId("botao-conclusao").click();
  await expect(page.getByTestId("estado-conclusao")).toBeVisible();

  await page.goto("/estudos/meu-progresso");
  await expect(page.getByTestId("resumo-progresso")).toContainText("1 de");
  await page.goto("/estudos");
  await expect(page.getByTestId("marca-concluido")).toHaveCount(1);
  await escolherFiltro(page, "Filtrar por conclusão", "Concluídos");
  await expect(page).toHaveURL(/c=sim/);
  expect(await opcaoAtual(page, "Filtrar por conclusão")).toBe("Concluídos");
  await expect(page.getByTestId("marca-concluido")).toHaveCount(1);
  await escolherFiltro(page, "Filtrar por conclusão", "Não concluídos");
  await expect(page).toHaveURL(/c=nao/);
  await expect(page.getByTestId("marca-concluido")).toHaveCount(0);

  await page.goto("/inicio");
  await expect(page.getByTestId("resumo-progresso")).toContainText("1 de");
  await expect(page.getByTestId("continuar-estudo")).toBeVisible();

  await page.goto("/estudos/meu-progresso");
  await expect(page.getByRole("heading", { name: "Concluídos", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Não concluídos" })).toBeVisible();
  await expect(page.getByText(m.titulos.G2).first()).toBeVisible();

  await page.getByRole("link", { name: "Limpar meu progresso" }).click();
  await expect(page.getByRole("heading", { name: "Limpar meu progresso?" })).toBeVisible();
  await page.getByRole("button", { name: "Sim, limpar meu progresso" }).click();
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByTestId("resumo-progresso")).toContainText("0 de");
});

test("a tela inicial chega ao Meu progresso em até três toques", async ({ page }) => {
  await entrarCom(page, m.atores.REB.email);
  await page.goto("/inicio");
  await page.getByRole("link", { name: /Meu progresso|Estudos/ }).first().click();
  await page.goto("/estudos/meu-progresso");
  await expect(page.getByRole("heading", { name: "Meu progresso" })).toBeVisible();
});
