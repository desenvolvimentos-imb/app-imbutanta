// T018 (História 1 da 011): o leitor responde o quiz no celular: bloco no fim do estudo (3 toques), uma pergunta por vez,
// voltar e mudar, revisar e enviar, resultado com texto e símbolo, recuperação ao fechar a aba e o botão Sair limpando o aparelho.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarQuizDireto, limparQuizzes, type QuizCriado } from "./ajuda/quiz";

let m: MatrizEstudos;
let quiz: QuizCriado;
let semQuizId: string;

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  m = await montarMatrizEstudos();
  quiz = await criarQuizDireto({ estudoId: m.estudos.G2, rotulo: "QG2" });
  // Estudo com quiz em RASCUNHO e estudo sem quiz: nenhum mostra o bloco.
  await criarQuizDireto({ estudoId: m.estudos.X2, estado: "rascunho", rotulo: "QX2" });
  semQuizId = (await criarEstudoDireto({ escopo: null, titulo: `Estudo sem quiz ${m.sufixo}` })).id;
});

const alternativa = (page: Page, texto: string) => page.getByRole("radio", { name: texto });

async function responderTudo(page: Page, marcar: number[] = [2, 3, 1]) {
  for (const [i, n] of marcar.entries()) {
    await alternativa(page, `Alternativa ${n} da pergunta ${i + 1} (QG2)`).check();
    if (i < marcar.length - 1) await page.getByRole("button", { name: "Próxima" }).click();
  }
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
}

test("o bloco Quiz aparece no fim do estudo e se chega nele em 3 toques a partir do início", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/inicio");
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: /^Estudos/ }).click(); // 1
  await page.getByRole("link", { name: new RegExp(m.titulos.G2) }).click(); // 2
  const bloco = page.getByTestId("bloco-quiz");
  await expect(bloco).toContainText("Quiz");
  await expect(bloco).toContainText("3 perguntas");
  await bloco.getByRole("link", { name: "Fazer quiz" }).click(); // 3
  await expect(page).toHaveURL(new RegExp(`/estudos/${m.estudos.G2}/quiz$`));
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 1 de 3");
});

test("estudo sem quiz e estudo com quiz em rascunho não mostram o bloco", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${semQuizId}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("bloco-quiz")).toHaveCount(0);
  await page.goto(`/estudos/${m.estudos.X2}`);
  await expect(page.getByRole("heading", { level: 1, name: m.titulos.X2 })).toBeVisible();
  await expect(page.getByTestId("bloco-quiz")).toHaveCount(0);
});

test("uma pergunta por vez, alternativas grandes, trocar a resposta e voltar", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 1 de 3");
  await expect(page.getByRole("group", { name: "Pergunta 1 do QG2?" })).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(3);
  const caixa = await page.getByRole("radio").first().locator("xpath=ancestor::label").boundingBox();
  expect(caixa!.height).toBeGreaterThanOrEqual(44);
  expect(caixa!.width).toBeGreaterThan(300);
  await alternativa(page, "Alternativa 1 da pergunta 1 (QG2)").check();
  await alternativa(page, "Alternativa 2 da pergunta 1 (QG2)").check(); // troca
  await page.getByRole("button", { name: "Próxima" }).click();
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 2 de 3");
  await page.getByRole("button", { name: "Anterior" }).click();
  await expect(alternativa(page, "Alternativa 2 da pergunta 1 (QG2)")).toBeChecked();
});

test("com pergunta sem resposta, Enviar fica desabilitado e o texto diz qual falta, com link para ela", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  await alternativa(page, "Alternativa 2 da pergunta 1 (QG2)").check();
  await page.getByRole("button", { name: "Próxima" }).click();
  await page.getByRole("button", { name: "Próxima" }).click();
  await alternativa(page, "Alternativa 1 da pergunta 3 (QG2)").check();
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
  await expect(page.getByTestId("faltam")).toHaveText("Falta responder a pergunta 2.");
  await expect(page.getByRole("button", { name: "Enviar", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Ir para a pergunta 2" }).click();
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 2 de 3");
});

test("enviar mostra a pontuação e, por pergunta, texto e símbolo, a marcada, a correta e a explicação", async ({ page }) => {
  await entrarCom(page, m.atores.REB.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  await responderTudo(page, [2, 1, 1]); // acerta 1 e 3, erra 2
  await page.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(page.getByTestId("resultado-titulo")).toHaveText("Você acertou 2 de 3");
  await expect(page.getByTestId("resultado-titulo")).toBeFocused();
  const itens = page.getByTestId("item-resultado");
  await expect(itens).toHaveCount(3);
  await expect(itens.nth(0)).toContainText("Acertou ✓");
  await expect(itens.nth(1)).toContainText("Errou ✗");
  await expect(itens.nth(1)).toContainText("Você marcou: Alternativa 1 da pergunta 2 (QG2)");
  await expect(itens.nth(1)).toContainText("Resposta correta: Alternativa 3 da pergunta 2 (QG2)");
  await expect(itens.nth(1)).toContainText("Explicação fictícia da pergunta 2 (QG2).");
  await expect(page.getByRole("button", { name: "Refazer quiz" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Voltar ao estudo" })).toBeVisible();
});

test("fechar a aba no meio e reabrir mantém o que foi marcado", async ({ page }) => {
  await entrarCom(page, m.atores.ENT.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  await alternativa(page, "Alternativa 3 da pergunta 1 (QG2)").check();
  await page.getByRole("button", { name: "Próxima" }).click();
  await alternativa(page, "Alternativa 1 da pergunta 2 (QG2)").check();
  await page.reload();
  await expect(page.getByText("Recuperamos as respostas")).toBeVisible();
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 2 de 3");
  await expect(alternativa(page, "Alternativa 1 da pergunta 2 (QG2)")).toBeChecked();
  await page.getByRole("button", { name: "Anterior" }).click();
  await expect(alternativa(page, "Alternativa 3 da pergunta 1 (QG2)")).toBeChecked();
});

test("o botão Sair apaga as respostas guardadas neste aparelho", async ({ page }) => {
  await entrarCom(page, m.atores.NM.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  await alternativa(page, "Alternativa 2 da pergunta 1 (QG2)").check();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("imbutanta:quiz:")).length)).toBe(1);
  await page.goto("/conta");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar/);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("imbutanta:quiz:")).length)).toBe(0);
});

test("quiz que mudou durante a resposta: envio recusado com mensagem clara e nada é contado", async ({ page }) => {
  await entrarCom(page, m.atores.PY.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  await responderTudo(page);
  // O quiz muda enquanto a pessoa estava respondendo (a versão do banco é outra).
  const { clienteAdmin } = await import("./ajuda/admin");
  const admin = clienteAdmin();
  const novaVersao = crypto.randomUUID();
  await admin.from("quizzes").update({ versao: novaVersao }).eq("id", quiz.quizId);
  await page.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(page.getByTestId("erro-quiz")).toContainText(/quiz mudou|foi alterado|mudou/i);
  await expect(page.getByRole("button", { name: "Começar de novo" })).toBeVisible();
  const { count } = await admin.from("tentativas_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", quiz.quizId).eq("pessoa_id", m.atores.PY.id);
  expect(count).toBe(0);
  await admin.from("quizzes").update({ versao: quiz.versao }).eq("id", quiz.quizId);
});
