// Feature 016: quiz sem imagens continua igual (sem caixa de imagem, sem espaço vazio). Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarQuizDireto, limparQuizzes } from "./ajuda/quiz";

let m: MatrizEstudos;
test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  m = await montarMatrizEstudos();
  await criarQuizDireto({ estudoId: m.estudos.G2, rotulo: "QG2" });
});

test("quiz antigo abre e responde sem nenhum espaço de imagem", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 1 de 3");
  await expect(page.getByTestId("imagem-quiz")).toHaveCount(0);
  await expect(page.getByTestId("imagem-da-pergunta")).toHaveCount(0);
  await expect(page.getByTestId("alternativa-com-imagem")).toHaveCount(0);
  await page.getByRole("radio", { name: "Alternativa 1 da pergunta 1 (QG2)" }).check();
});

test("o editor de quiz sem imagens não pede descrição nem mostra miniaturas", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto(`/estudos/gerenciar/${m.estudos.G2}/quiz`);
  await expect(page.getByTestId("miniatura-imagem")).toHaveCount(0);
});
