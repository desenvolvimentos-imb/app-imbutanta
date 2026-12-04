// T055 (História 4 da 011): refazer o quiz e acompanhar a própria evolução: última e melhor, data, "Refazer quiz", tentativas que
// não se apagam, totais de épocas diferentes, nada de ranking/tempo, e "Continuar quiz" com respostas em andamento.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos } from "./ajuda/estudos";
import { criarPessoa, type Pessoa } from "./ajuda/informativos";
import { criarQuizDireto, criarTentativaDireta, limparQuizzes } from "./ajuda/quiz";

const sufixo = `${Date.now()}`.slice(-8);
let leitor: Pessoa;

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  leitor = await criarPessoa("Leitor", sufixo);
});

async function estudoComQuiz(rotulo: string) {
  const estudo = await criarEstudoDireto({ escopo: null, titulo: `${rotulo} ${sufixo}` });
  const quiz = await criarQuizDireto({ estudoId: estudo.id, rotulo });
  return { estudo, quiz };
}

async function celular(page: Page) {
  await entrarCom(page, leitor.email);
  await page.setViewportSize({ width: 390, height: 844 });
}

async function responder(page: Page, rotulo: string, marcar: number[]) {
  for (const [i, n] of marcar.entries()) {
    await page.getByRole("radio", { name: `Alternativa ${n} da pergunta ${i + 1} (${rotulo})` }).check();
    if (i < marcar.length - 1) await page.getByRole("button", { name: "Próxima" }).click();
  }
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
  await page.getByRole("button", { name: /^Enviar/ }).click();
}

test("sem tentativa mostra só a quantidade e Fazer quiz; depois de responder mostra última, melhor e Refazer quiz", async ({ page }) => {
  const { estudo } = await estudoComQuiz("Ref1");
  await celular(page);
  await page.goto(`/estudos/${estudo.id}`);
  const bloco = page.getByTestId("bloco-quiz");
  await expect(bloco).toContainText("3 perguntas");
  await expect(bloco.getByRole("link", { name: "Fazer quiz", exact: true })).toBeVisible();
  await expect(bloco.getByTestId("pontuacoes-quiz")).toHaveCount(0);

  await bloco.getByRole("link", { name: "Fazer quiz", exact: true }).click();
  await responder(page, "Ref1", [2, 3, 1]);
  await expect(page.getByText("Você acertou 3 de 3")).toBeVisible();
  await page.goto(`/estudos/${estudo.id}`);
  await expect(bloco.getByTestId("pontuacoes-quiz")).toContainText("Última tentativa: 3 de 3");
  await expect(bloco.getByTestId("pontuacoes-quiz")).toContainText("Melhor: 3 de 3");
  await expect(bloco.getByRole("link", { name: "Refazer quiz" })).toBeVisible();
  await expect(bloco.getByRole("link", { name: "Fazer quiz", exact: true })).toHaveCount(0);
});

test("três tentativas mostram a última e a melhor corretas e as anteriores não se apagam", async ({ page }) => {
  const { estudo, quiz } = await estudoComQuiz("Ref2");
  for (const [acertos, dia] of [[1, "01"], [3, "02"], [2, "03"]] as const) {
    await criarTentativaDireta({ quizId: quiz.quizId, pessoaId: leitor.id, acertos, total: 3, versao: quiz.versao, em: `2026-11-${dia}T15:00:00Z` });
  }
  await celular(page);
  await page.goto(`/estudos/${estudo.id}`);
  const p = page.getByTestId("pontuacoes-quiz");
  await expect(p).toContainText("Última tentativa: 2 de 3 · 3 de novembro de 2026");
  await expect(p).toContainText("Melhor: 3 de 3 · 2 de novembro de 2026");

  // Refazer abre vazio, sem nada da tentativa anterior; enviar mais uma NÃO apaga as três.
  await page.getByRole("link", { name: "Refazer quiz" }).click();
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 1 de 3");
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(page.getByText(/Última tentativa|Melhor:/)).toHaveCount(0);
  await responder(page, "Ref2", [1, 1, 1]);
  await expect(page.getByText(/Você acertou \d de 3/)).toBeVisible();
  const { count } = await clienteAdmin().from("tentativas_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", quiz.quizId);
  expect(count).toBe(4);
});

test("quiz refeito com outro número de perguntas mostra o total de cada época", async ({ page }) => {
  const { estudo, quiz } = await estudoComQuiz("Ref3");
  await criarTentativaDireta({ quizId: quiz.quizId, pessoaId: leitor.id, acertos: 5, total: 8, versao: quiz.versao, em: "2026-11-01T15:00:00Z" });
  await criarTentativaDireta({ quizId: quiz.quizId, pessoaId: leitor.id, acertos: 7, total: 10, versao: quiz.versao, em: "2026-11-02T15:00:00Z" });
  await celular(page);
  await page.goto(`/estudos/${estudo.id}`);
  const p = page.getByTestId("pontuacoes-quiz");
  await expect(p).toContainText("Última tentativa: 7 de 10");
  await expect(p).toContainText("Melhor: 7 de 10");
  // E a de 5 de 8 continua registrada com o total da época dela: melhor por proporção entre 5/8 e 7/10 é 7/10; 3/4 venceria.
  await criarTentativaDireta({ quizId: quiz.quizId, pessoaId: leitor.id, acertos: 4, total: 4, versao: quiz.versao, em: "2026-11-03T15:00:00Z" });
  await page.reload();
  await expect(p).toContainText("Melhor: 4 de 4");
});

test("nenhuma tela do quiz tem ranking, comparação, tempo ou contagem regressiva", async ({ page }) => {
  const { estudo, quiz } = await estudoComQuiz("Ref4");
  await criarTentativaDireta({ quizId: quiz.quizId, pessoaId: leitor.id, acertos: 2, total: 3, versao: quiz.versao });
  await celular(page);
  const proibido = /ranking|classifica|posição|compar|tempo restante|segundos|minutos|cronômetro|contagem regressiva|outras pessoas/i;
  await page.goto(`/estudos/${estudo.id}`);
  expect(await page.getByTestId("bloco-quiz").innerText()).not.toMatch(proibido);
  await page.goto(`/estudos/${estudo.id}/quiz`);
  expect(await page.locator("main").innerText()).not.toMatch(proibido);
  await responder(page, "Ref4", [2, 3, 1]);
  await expect(page.getByText("Você acertou 3 de 3")).toBeVisible();
  expect(await page.locator("main").innerText()).not.toMatch(proibido);
});

test("com respostas em andamento aparece Continuar quiz; Começar de novo apaga", async ({ page }) => {
  const { estudo } = await estudoComQuiz("Ref5");
  await celular(page);
  await page.goto(`/estudos/${estudo.id}/quiz`);
  await page.getByRole("radio", { name: "Alternativa 2 da pergunta 1 (Ref5)" }).check();
  await page.getByRole("button", { name: "Próxima" }).click();
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 2 de 3");
  await page.goto(`/estudos/${estudo.id}`);
  const bloco = page.getByTestId("bloco-quiz");
  await expect(bloco).toContainText("Você parou na pergunta 2");
  await bloco.getByRole("link", { name: "Continuar quiz" }).click();
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 2 de 3");
  await page.goto(`/estudos/${estudo.id}`);
  await bloco.getByRole("button", { name: "Começar de novo" }).click();
  await expect(bloco.getByTestId("continuar-quiz")).toHaveCount(0);
  await bloco.getByRole("link", { name: "Fazer quiz", exact: true }).click();
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 1 de 3");
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
});
