// Feature 016: a prévia mostra as imagens como o leitor verá e NÃO conta tentativa. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarQuizDireto, limparQuizzes } from "./ajuda/quiz";
import { criarImagemDireta } from "./ajuda/imagens-quiz";
import { clienteAdmin } from "./ajuda/admin";

let m: MatrizEstudos;
let quizId: string;

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  m = await montarMatrizEstudos();
  const q = await criarQuizDireto({ estudoId: m.estudos.G1, estado: "rascunho", rotulo: "QG1" });
  quizId = q.quizId;
  await criarImagemDireta({ quiz: q, descricao: "Mapa fictício da prévia" });
});

test("a prévia mostra a imagem e não grava tentativa", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/gerenciar/${m.estudos.G1}/quiz/previa`);
  await expect(page.getByTestId("faixa-previa-quiz")).toBeVisible();
  await expect(page.getByTestId("imagem-da-pergunta").getByTestId("imagem-quiz")).toBeVisible();
  await page.getByRole("radio", { name: /Alternativa 1 da pergunta 1/ }).check();
  const { count } = await clienteAdmin().from("tentativas_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", quizId);
  expect(count).toBe(0);
});
