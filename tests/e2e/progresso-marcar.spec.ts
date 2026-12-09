// Feature 017, marcar e desmarcar a conclusão de um estudo (RF-001 a RF-007). Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarQuizDireto, limparQuizzes } from "./ajuda/quiz";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  m = await montarMatrizEstudos();
});

test("marcar mostra a data, recarregar mantém e desmarcar volta ao início", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${m.estudos.G2}`);
  const botao = page.getByTestId("botao-conclusao");
  await expect(botao).toHaveText("Marcar como concluído");
  await botao.click();
  await expect(botao).toHaveText("Desmarcar conclusão");
  await expect(page.getByTestId("estado-conclusao")).toContainText("Concluído");
  await page.reload();
  await expect(page.getByTestId("botao-conclusao")).toHaveText("Desmarcar conclusão");
  await page.getByTestId("botao-conclusao").click();
  await expect(page.getByTestId("botao-conclusao")).toHaveText("Marcar como concluído");
  await expect(page.getByTestId("estado-conclusao")).toHaveCount(0);
});

test("toque duplo resulta em uma única conclusão", async ({ page }) => {
  await entrarCom(page, m.atores.PY.email);
  await page.goto(`/estudos/${m.estudos.G2}`);
  await page.getByTestId("botao-conclusao").dblclick();
  await expect(page.getByTestId("estado-conclusao")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("botao-conclusao")).toHaveText("Desmarcar conclusão");
});

test("falha de rede mostra o erro e mantém o botão como estava", async ({ page }) => {
  await entrarCom(page, m.atores.NM.email);
  await page.goto(`/estudos/${m.estudos.G2}`);
  await page.route("**/estudos/**", (rota) => (rota.request().method() === "POST" ? rota.abort("failed") : rota.continue()));
  await page.getByTestId("botao-conclusao").click();
  await expect(page.getByTestId("erro-conclusao")).toBeVisible();
  await expect(page.getByTestId("botao-conclusao")).toHaveText("Marcar como concluído");
  await expect(page.getByTestId("estado-conclusao")).toHaveCount(0);
});

test("responder ao quiz não conclui o estudo", async ({ page }) => {
  await criarQuizDireto({ estudoId: m.estudos.G2, rotulo: "QP" });
  await entrarCom(page, m.atores.ENT.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  await page.getByRole("radio").first().check();
  await page.goto(`/estudos/${m.estudos.G2}`);
  await expect(page.getByTestId("botao-conclusao")).toHaveText("Marcar como concluído");
});
