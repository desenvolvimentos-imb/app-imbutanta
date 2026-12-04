// T067 (História 6 da 011): o que acontece quando o quiz, o estudo ou a participação mudam enquanto alguém responde. Mudanças feitas pelo
// banco (como a gestão faria), observadas pelo celular do leitor. Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos } from "./ajuda/estudos";
import { criarMinisterio, criarPessoa, vincular, type Pessoa } from "./ajuda/informativos";
import { criarQuizDireto, limparQuizzes } from "./ajuda/quiz";

const sufixo = `${Date.now()}`.slice(-8);
let leitor: Pessoa, lider: Pessoa;
let X: { id: string; nome: string };

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  leitor = await criarPessoa("Leitor", sufixo);
  lider = await criarPessoa("Lider", sufixo);
  X = await criarMinisterio(`Ministério X ${sufixo}`);
  await vincular(lider.id, X.id, "lider");
  await vincular(leitor.id, X.id, "participante");
});

async function novo(rotulo: string) {
  const estudo = await criarEstudoDireto({ escopo: X.id, titulo: `${rotulo} ${sufixo}` });
  const quiz = await criarQuizDireto({ estudoId: estudo.id, rotulo });
  return { estudo, quiz };
}
const tentativas = async (quizId: string) =>
  (await clienteAdmin().from("tentativas_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", quizId)).count;

async function celular(page: Page, email = leitor.email) {
  await entrarCom(page, email);
  await page.setViewportSize({ width: 390, height: 844 });
}
async function marcarTudoEIrParaRevisao(page: Page, rotulo: string) {
  for (const [i, n] of [2, 3, 1].entries()) {
    await page.getByRole("radio", { name: `Alternativa ${n} da pergunta ${i + 1} (${rotulo})` }).check();
    if (i < 2) await page.getByRole("button", { name: "Próxima" }).click();
  }
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
}
const enviar = (page: Page) => page.getByRole("button", { name: /^Enviar/ }).click();

test("(a) despublicar e republicar enquanto responde: envio recusado, nada contado, Começar de novo recarrega e limpa o aparelho", async ({ page }) => {
  const { estudo, quiz } = await novo("MudA");
  await celular(page);
  await page.goto(`/estudos/${estudo.id}/quiz`);
  await marcarTudoEIrParaRevisao(page, "MudA");
  const admin = clienteAdmin();
  await admin.from("quizzes").update({ situacao: "rascunho", versao: randomUUID() }).eq("id", quiz.quizId);
  await admin.from("quizzes").update({ situacao: "publicado", versao: randomUUID() }).eq("id", quiz.quizId);
  await enviar(page);
  await expect(page.getByTestId("erro-quiz")).toContainText("Este quiz foi alterado enquanto você respondia. Suas respostas não foram contadas. Você pode começar de novo.");
  expect(await tentativas(quiz.quizId)).toBe(0);
  await page.getByRole("button", { name: "Começar de novo" }).click();
  await expect(page.getByTestId("progresso-quiz")).toHaveText("Pergunta 1 de 3");
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
});

test("(b) removido do ministério enquanto responde: mensagem de acesso perdido, sem Tentar de novo, nada gravado", async ({ page }) => {
  const { estudo, quiz } = await novo("MudB");
  const saindo = await criarPessoa("Saindo", sufixo);
  await vincular(saindo.id, X.id, "participante");
  await celular(page, saindo.email);
  await page.goto(`/estudos/${estudo.id}/quiz`);
  await marcarTudoEIrParaRevisao(page, "MudB");
  await clienteAdmin().from("participacoes_ministerio").delete().eq("ministerio_id", X.id).eq("perfil_id", saindo.id);
  await enviar(page);
  await expect(page.getByTestId("erro-quiz")).toContainText("Você não tem mais acesso a este estudo. Suas respostas não foram guardadas.");
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toHaveCount(0);
  expect(await tentativas(quiz.quizId)).toBe(0);
});

test("(c) estudo arquivado: o bloco e o responder continuam funcionando", async ({ page }) => {
  const { estudo, quiz } = await novo("MudC");
  await clienteAdmin().from("estudos").update({ situacao: "arquivado" }).eq("id", estudo.id);
  await celular(page);
  await page.goto(`/estudos/${estudo.id}`);
  await expect(page.getByTestId("bloco-quiz")).toBeVisible();
  await page.getByRole("link", { name: "Fazer quiz", exact: true }).click();
  await marcarTudoEIrParaRevisao(page, "MudC");
  await enviar(page);
  await expect(page.getByText("Você acertou 3 de 3")).toBeVisible();
  expect(await tentativas(quiz.quizId)).toBe(1);
});

test("(d) estudo volta a rascunho: o leitor vê 'Estudo não disponível'; quem gerencia continua vendo", async ({ page, browser }) => {
  const { estudo } = await novo("MudD");
  await clienteAdmin().from("estudos").update({ situacao: "rascunho" }).eq("id", estudo.id);
  await celular(page);
  await page.goto(`/estudos/${estudo.id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Estudo não disponível" })).toBeVisible();
  await page.goto(`/estudos/${estudo.id}/quiz`);
  await expect(page.getByText(/Quiz não disponível/i).first()).toBeVisible();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const gestor = await ctx.newPage();
  await entrarCom(gestor, lider.email);
  await gestor.goto(`/estudos/gerenciar/${estudo.id}/quiz`);
  await expect(gestor.getByText("Para editar, volte o quiz a rascunho.")).toBeVisible();
  await ctx.close();
});

test("(e) estudo excluído com quiz e tentativas: tudo some", async ({ page }) => {
  const { estudo, quiz } = await novo("MudE");
  await clienteAdmin().from("tentativas_quiz").insert({ id: randomUUID(), quiz_id: quiz.quizId, pessoa_id: leitor.id, versao: quiz.versao, acertos: 1, total: 3 });
  await clienteAdmin().from("estudos").delete().eq("id", estudo.id);
  expect(await tentativas(quiz.quizId)).toBe(0);
  const { count } = await clienteAdmin().from("quizzes").select("id", { count: "exact", head: true }).eq("id", quiz.quizId);
  expect(count).toBe(0);
  await celular(page);
  await page.goto(`/estudos/${estudo.id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Estudo não disponível" })).toBeVisible();
});

test("(f) quiz alterado depois que o leitor já vê o resultado: o resultado permanece; ao atualizar, o bloco muda", async ({ page }) => {
  const { estudo, quiz } = await novo("MudF");
  await celular(page);
  await page.goto(`/estudos/${estudo.id}/quiz`);
  await marcarTudoEIrParaRevisao(page, "MudF");
  await enviar(page);
  await expect(page.getByText("Você acertou 3 de 3")).toBeVisible();
  await clienteAdmin().from("quizzes").update({ situacao: "rascunho", versao: randomUUID() }).eq("id", quiz.quizId);
  await expect(page.getByText("Você acertou 3 de 3")).toBeVisible();
  await page.goto(`/estudos/${estudo.id}`);
  await expect(page.getByTestId("bloco-quiz")).toHaveCount(0);
});

test("(g) duas abas do mesmo leitor: cada tentativa conta uma vez, nunca mais que uma por aba", async ({ page, context }) => {
  const { estudo, quiz } = await novo("MudG");
  await celular(page);
  const outra = await context.newPage();
  await outra.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/${estudo.id}/quiz`);
  await outra.goto(`/estudos/${estudo.id}/quiz`);
  await marcarTudoEIrParaRevisao(page, "MudG");
  await marcarTudoEIrParaRevisao(outra, "MudG");
  await enviar(page);
  await expect(page.getByText("Você acertou 3 de 3")).toBeVisible();
  await enviar(outra);
  await expect(outra.getByText("Você acertou 3 de 3")).toBeVisible();
  // As abas dividem o rascunho do aparelho: se a segunda recuperou o da primeira, as duas usam o MESMO identificador e contam uma vez;
  // se cada uma começou sozinha, contam uma cada. Nunca mais que uma por aba (e nunca zero).
  const total = await tentativas(quiz.quizId);
  expect(total).toBeGreaterThanOrEqual(1);
  expect(total).toBeLessThanOrEqual(2);
});
