// T062 (História 5 da 011): o resumo para quem gerencia aparece só com 3 ou mais pessoas e nenhuma tela identifica ninguém.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos } from "./ajuda/estudos";
import { criarMinisterio, criarPessoa, vincular, type Pessoa } from "./ajuda/informativos";
import { criarQuizDireto, criarTentativaDireta, limparQuizzes } from "./ajuda/quiz";

const sufixo = `${Date.now()}`.slice(-8);
let lider: Pessoa, leitor: Pessoa, a: Pessoa, b: Pessoa, c: Pessoa;
let estudoId: string;
let quiz: Awaited<ReturnType<typeof criarQuizDireto>>;

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  lider = await criarPessoa("Lider", sufixo);
  leitor = await criarPessoa("Leitor", sufixo);
  a = await criarPessoa("Ana", sufixo);
  b = await criarPessoa("Beto", sufixo);
  c = await criarPessoa("Cris", sufixo);
  const X = await criarMinisterio(`Ministério X ${sufixo}`);
  await vincular(lider.id, X.id, "lider");
  await vincular(leitor.id, X.id, "participante");
  estudoId = (await criarEstudoDireto({ escopo: X.id, titulo: `Estudo de privacidade ${sufixo}` })).id;
  quiz = await criarQuizDireto({ estudoId, rotulo: "Priv", criadoPor: lider.id });
});

const tentativa = (p: Pessoa, acertos: number) => criarTentativaDireta({ quizId: quiz.quizId, pessoaId: p.id, acertos, total: 3, versao: quiz.versao });

test("com 2 pessoas o líder vê só 'Poucas respostas ainda', no cartão e no editor, e o texto de privacidade", async ({ page }) => {
  await tentativa(a, 3);
  await tentativa(b, 1);
  await entrarCom(page, lider.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/gerenciar/${estudoId}`);
  const cartao = page.getByTestId("cartao-quiz").getByTestId("resumo-quiz");
  await expect(cartao).toContainText("Poucas respostas ainda");
  expect(await cartao.innerText()).not.toMatch(/\d+ pessoas|%/);
  await page.goto(`/estudos/gerenciar/${estudoId}/quiz`);
  await expect(page.getByTestId("resumo-quiz")).toContainText("Poucas respostas ainda");
  await expect(page.getByText("O quiz não mostra quem acertou ou errou: o resumo só aparece quando ao menos 3 pessoas responderam.")).toBeVisible();
});

test("com 3 pessoas aparece a quantidade e a média; a prévia do líder não altera o resumo", async ({ page }) => {
  await tentativa(c, 2); // ana 3, beto 1, cris 2 de 3 = 6/9 = 67%
  await entrarCom(page, lider.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/gerenciar/${estudoId}`);
  await expect(page.getByTestId("cartao-quiz").getByTestId("resumo-quiz")).toContainText("3 pessoas responderam; média de 67% de acertos");
  await page.goto(`/estudos/gerenciar/${estudoId}/quiz`);
  await expect(page.getByTestId("resumo-quiz")).toContainText("3 pessoas responderam; média de 67% de acertos");

  const antes = await clienteAdmin().from("tentativas_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", quiz.quizId);
  await page.goto(`/estudos/gerenciar/${estudoId}/quiz/previa`);
  for (const [i, n] of [2, 3, 1].entries()) {
    await page.getByRole("radio", { name: `Alternativa ${n} da pergunta ${i + 1} (Priv)` }).check();
    if (i < 2) await page.getByRole("button", { name: "Próxima" }).click();
  }
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
  await page.getByRole("button", { name: /^Enviar/ }).click();
  await expect(page.getByText("Você acertou 3 de 3")).toBeVisible();
  const depois = await clienteAdmin().from("tentativas_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", quiz.quizId);
  expect(depois.count).toBe(antes.count);
  await page.goto(`/estudos/gerenciar/${estudoId}`);
  await expect(page.getByTestId("cartao-quiz").getByTestId("resumo-quiz")).toContainText("3 pessoas responderam");
});

test("nenhuma tela de gestão traz nome, e-mail ou resultado individual de quem respondeu", async ({ page }) => {
  await entrarCom(page, lider.email);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const rota of [`/estudos/gerenciar/${estudoId}`, `/estudos/gerenciar/${estudoId}/quiz`, `/estudos/gerenciar/${estudoId}/quiz/previa`]) {
    await page.goto(rota);
    const html = await page.content();
    for (const p of [a, b, c, leitor]) {
      expect(html).not.toContain(p.email);
      expect(html).not.toContain(p.id);
    }
    expect(html).not.toMatch(/Ana |Beto |Cris /);
  }
});

test("leitor comum não vê resumo, média nem quantidade de pessoas", async ({ page }) => {
  await entrarCom(page, leitor.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/${estudoId}`);
  await expect(page.getByTestId("bloco-quiz")).toBeVisible();
  expect(await page.locator("main").innerText()).not.toMatch(/pessoas responderam|Poucas respostas|média de/i);
  expect(await page.getByTestId("resumo-quiz").count()).toBe(0);
});
