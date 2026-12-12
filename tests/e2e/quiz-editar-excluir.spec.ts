// T049 (História 3 da 011): editar um quiz publicado exige voltá-lo a rascunho (com aviso), excluir pede confirmação e apaga os
// resultados, falha de rede não altera nada, e quem estava respondendo quando o quiz voltou a rascunho tem o envio recusado.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos } from "./ajuda/estudos";
import { criarPessoa, type Pessoa } from "./ajuda/informativos";
import { criarQuizDireto, criarTentativaDireta, limparQuizzes } from "./ajuda/quiz";

const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, leitor: Pessoa;

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  adm = await criarPessoa("Adm", sufixo, { administrador: true });
  leitor = await criarPessoa("Leitor", sufixo);
});

async function novoEstudoComQuiz(rotulo: string) {
  const estudo = await criarEstudoDireto({ escopo: null, titulo: `${rotulo} ${sufixo}` });
  const quiz = await criarQuizDireto({ estudoId: estudo.id, rotulo });
  return { estudo, quiz };
}

async function situacao(estudoId: string) {
  const { data } = await clienteAdmin().from("quizzes").select("situacao").eq("estudo_id", estudoId).maybeSingle();
  return (data?.situacao as string | undefined) ?? null;
}

test("quiz publicado abre somente leitura e voltar a rascunho avisa, cancela e confirma", async ({ page }) => {
  const { estudo } = await novoEstudoComQuiz("Pub");
  await entrarCom(page, adm.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/gerenciar/${estudo.id}/quiz`);
  await expect(page.getByText("Para editar, volte o quiz a rascunho.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Salvar rascunho" })).toHaveCount(0);

  await page.getByRole("button", { name: "Voltar a rascunho" }).click();
  await expect(page.getByTestId("alerta-despublicar")).toHaveText(
    "As pontuações já guardadas continuam registradas, mas podem não corresponder às perguntas novas. Quem estiver respondendo agora terá o envio recusado e poderá recomeçar.",
  );
  await page.getByRole("button", { name: "Cancelar" }).click();
  expect(await situacao(estudo.id)).toBe("publicado");

  await page.getByRole("button", { name: "Voltar a rascunho" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Voltar a rascunho" }).click();
  await expect(page.getByRole("button", { name: "Salvar rascunho" })).toBeVisible();
  expect(await situacao(estudo.id)).toBe("rascunho");
});

test("excluir pede confirmação, avisa que apaga resultados e volta ao estudo", async ({ page }) => {
  const { estudo, quiz } = await novoEstudoComQuiz("Exc");
  await criarTentativaDireta({ quizId: quiz.quizId, pessoaId: leitor.id, acertos: 2, total: 3, versao: quiz.versao });
  await entrarCom(page, adm.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/gerenciar/${estudo.id}/quiz`);
  await page.getByRole("button", { name: "Excluir quiz" }).click();
  await expect(page.getByTestId("alerta-excluir")).toHaveText("Excluir o quiz apaga também os resultados de todas as pessoas. Isso não pode ser desfeito.");
  await page.getByRole("button", { name: "Cancelar" }).click();
  expect(await situacao(estudo.id)).toBe("publicado");

  await page.getByRole("button", { name: "Excluir quiz" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Excluir quiz" }).click();
  await expect(page).toHaveURL(new RegExp(`/estudos/gerenciar/${estudo.id}\\?alerta=quiz-excluido`));
  expect(await situacao(estudo.id)).toBeNull();
  const { count } = await clienteAdmin().from("tentativas_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", quiz.quizId);
  expect(count).toBe(0);
});

test("falha de rede ao voltar a rascunho mantém o quiz e explica", async ({ page }) => {
  const { estudo } = await novoEstudoComQuiz("Rede");
  await entrarCom(page, adm.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/gerenciar/${estudo.id}/quiz`);
  await page.getByRole("button", { name: "Voltar a rascunho" }).click();
  await page.route("**/*", (r) => (r.request().method() === "POST" ? r.abort() : r.continue()));
  await page.getByRole("alertdialog").getByRole("button", { name: "Voltar a rascunho" }).click();
  await expect(page.getByTestId("erro-acoes-quiz")).toContainText("Sem conexão");
  await page.unroute("**/*");
  expect(await situacao(estudo.id)).toBe("publicado");
});

test("quem respondia quando o quiz voltou a rascunho tem o envio recusado e nada é contado", async ({ page }) => {
  const { estudo, quiz } = await novoEstudoComQuiz("Mud");
  await entrarCom(page, leitor.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/${estudo.id}/quiz`);
  for (const [i, n] of [2, 3, 1].entries()) {
    await page.getByRole("radio", { name: `Alternativa ${n} da pergunta ${i + 1} (Mud)` }).check();
    if (i < 2) await page.getByRole("button", { name: "Próxima" }).click();
  }
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
  // Enquanto isso, a gestão volta o quiz a rascunho (muda a versão).
  const { error } = await clienteAdmin().from("quizzes").update({ situacao: "rascunho", versao: crypto.randomUUID() }).eq("id", quiz.quizId);
  expect(error).toBeNull();
  await page.getByRole("button", { name: /^Enviar/ }).click();
  await expect(page.getByTestId("erro-quiz")).toContainText("Este quiz foi alterado enquanto você respondia");
  await expect(page.getByRole("button", { name: "Começar de novo" })).toBeVisible();
  const { count } = await clienteAdmin().from("tentativas_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", quiz.quizId);
  expect(count).toBe(0);
});
