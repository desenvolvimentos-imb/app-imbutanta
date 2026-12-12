// T037 (História 2 da 011): quem gerencia cria, edita, reordena e PUBLICA o quiz no celular, com a prévia que não conta. Cobre o
// escopo por papel, o limite de perguntas e de alternativas, o erro junto do campo ao publicar incompleto, a falha de salvamento
// sem perder nada e o aviso ao sair. Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos } from "./ajuda/estudos";
import { criarMinisterio, criarPessoa, vincular, type Pessoa } from "./ajuda/informativos";
import { limparQuizzes } from "./ajuda/quiz";

const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, lx: Pessoa, ly: Pessoa, px: Pessoa, nm: Pessoa;
let X: { id: string; nome: string };
let estudoX: string;
let estudoX2: string;
let estudoGeral: string;

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  adm = await criarPessoa("Adm", sufixo, { administrador: true });
  lx = await criarPessoa("Lx", sufixo);
  ly = await criarPessoa("Ly", sufixo);
  px = await criarPessoa("Px", sufixo);
  nm = await criarPessoa("Nm", sufixo);
  X = await criarMinisterio(`Ministério X ${sufixo}`);
  const Y = await criarMinisterio(`Ministério Y ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(ly.id, Y.id, "lider");
  await vincular(px.id, X.id, "participante");
  estudoX = (await criarEstudoDireto({ escopo: X.id, titulo: `Estudo de X ${sufixo}` })).id;
  estudoX2 = (await criarEstudoDireto({ escopo: X.id, titulo: `Segundo de X ${sufixo}` })).id;
  estudoGeral = (await criarEstudoDireto({ escopo: null, titulo: `Geral ${sufixo}` })).id;
});

const pergunta = (page: Page, n: number) => page.getByTestId("pergunta-editor").nth(n - 1);
const campoCorreta = (page: Page, n: number, m: number) => pergunta(page, n).getByRole("radio", { name: new RegExp(`alternativa ${m} da pergunta ${n}`, "i") });

async function preencher(page: Page, n: number, enunciado: string, alternativas: string[], correta: number, explicacao?: string) {
  await page.getByLabel(`Enunciado da pergunta ${n}`, { exact: true }).fill(enunciado);
  for (const [i, t] of alternativas.entries()) {
    if (i >= 2 && (await page.getByLabel(`Alternativa ${i + 1} da pergunta ${n}`, { exact: true }).count()) === 0) {
      await page.getByRole("button", { name: `Adicionar alternativa à pergunta ${n}` }).click();
    }
    await page.getByLabel(`Alternativa ${i + 1} da pergunta ${n}`, { exact: true }).fill(t);
  }
  await campoCorreta(page, n, correta).check();
  if (explicacao) await page.getByLabel(`Explicação da pergunta ${n} (opcional)`, { exact: true }).fill(explicacao);
}

test("líder de X: Adicionar quiz, escreve, reordena, remove, vê limites, publica e a prévia não conta", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/gerenciar/${estudoX}`);
  await expect(page.getByTestId("estado-cartao-quiz")).toContainText("Sem quiz");
  await page.getByRole("link", { name: "Adicionar quiz" }).click();
  await expect(page).toHaveURL(new RegExp(`/estudos/gerenciar/${estudoX}/quiz$`));
  await expect(page.getByTestId("estado-quiz")).toContainText("Rascunho");
  await expect(page.getByTestId("pergunta-editor")).toHaveCount(1);
  await expect(page.getByTestId("alternativa-editor")).toHaveCount(2);

  await preencher(page, 1, "Qual é a primeira?", ["Primeira", "Segunda"], 1, "Porque é a primeira.");
  await page.getByRole("button", { name: "Adicionar pergunta" }).click();
  await preencher(page, 2, "Qual é a segunda?", ["A", "B", "C"], 3);
  await page.getByRole("button", { name: "Adicionar pergunta" }).click();
  await preencher(page, 3, "Qual é a terceira?", ["Um", "Dois"], 2);

  // O primeiro não sobe e o último não desce.
  await expect(page.getByRole("button", { name: "Subir pergunta 1" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Descer pergunta 3" })).toHaveCount(0);
  // Reordena: a pergunta 3 sobe e vira a 2.
  await page.getByRole("button", { name: "Subir pergunta 3" }).click();
  await expect(page.getByLabel("Enunciado da pergunta 2", { exact: true })).toHaveValue("Qual é a terceira?");
  // A marca de correta foi junto com a pergunta (a alternativa "Dois" é a 2).
  await expect(campoCorreta(page, 2, 2)).toBeChecked();
  // Reordena alternativas: sobe a B da pergunta 3 (que agora é "Qual é a segunda?"): a correta (C) continua marcada.
  await page.getByRole("button", { name: "Subir alternativa 2 da pergunta 3" }).click();
  await expect(page.getByLabel("Alternativa 1 da pergunta 3", { exact: true })).toHaveValue("B");
  await expect(campoCorreta(page, 3, 3)).toBeChecked();
  // Remove uma alternativa (a "A", agora segunda).
  await page.getByRole("button", { name: "Remover alternativa 2 da pergunta 3" }).click();
  await expect(page.getByTestId("pergunta-editor").nth(2).getByTestId("alternativa-editor")).toHaveCount(2);
  // Remover uma pergunta com texto pede confirmação.
  await page.getByRole("button", { name: "Adicionar pergunta" }).click();
  await page.getByLabel("Enunciado da pergunta 4", { exact: true }).fill("Vai sair");
  await page.getByRole("button", { name: "Remover pergunta 4" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "Sim, remover a pergunta 4" }).click();
  await expect(page.getByTestId("pergunta-editor")).toHaveCount(3);

  // Publicar com o enunciado vazio: o erro aparece junto do campo e nada é publicado.
  await page.getByLabel("Enunciado da pergunta 1", { exact: true }).fill("");
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByTestId("erro-campo")).toHaveText("Pergunta 1: falta o enunciado.");
  await expect(page.getByTestId("resumo-erros")).toContainText("Pergunta 1: falta o enunciado.");
  expect((await clienteAdmin().from("quizzes").select("id").eq("estudo_id", estudoX)).data).toHaveLength(0);

  // Corrige e salva o rascunho; depois a prévia (exige o quiz salvo).
  await page.getByLabel("Enunciado da pergunta 1", { exact: true }).fill("Qual é a primeira?");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByTestId("alerta-quiz")).toHaveText("Rascunho salvo.");
  await page.getByRole("button", { name: "Prévia" }).click();
  await expect(page.getByTestId("faixa-previa-quiz")).toContainText("não é contada");
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Próxima" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Próxima" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
  await page.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(page.getByTestId("resultado-titulo")).toContainText(/Você acertou \d de 3/);
  const { count } = await clienteAdmin().from("tentativas_quiz").select("id", { count: "exact", head: true });
  expect(count).toBe(0); // a prévia não contou
  await page.getByRole("link", { name: "Voltar a editar" }).click();

  // Publica.
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/estudos/gerenciar/${estudoX}`));
  await expect(page.getByTestId("estado-cartao-quiz")).toContainText("Publicado");
  await expect(page.getByTestId("estado-cartao-quiz")).toContainText("3 perguntas");
});

test("depois de publicado, o editor fica só leitura e o participante vê o bloco Quiz no estudo", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto(`/estudos/gerenciar/${estudoX}/quiz`);
  await expect(page.getByTestId("estado-quiz")).toContainText("Publicado");
  await expect(page.getByText("Para editar, volte o quiz a rascunho.")).toBeVisible();
  await expect(page.getByLabel("Enunciado da pergunta 1", { exact: true })).toHaveJSProperty("readOnly", true);
  await expect(page.getByRole("button", { name: "Salvar rascunho" })).toHaveCount(0);

  await page.context().clearCookies();
  await entrarCom(page, px.email);
  await page.goto(`/estudos/${estudoX}`);
  await expect(page.getByTestId("bloco-quiz")).toContainText("3 perguntas");
});

test("limites: a 21ª pergunta e a 6ª alternativa não existem", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto(`/estudos/gerenciar/${estudoX2}/quiz`);
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Adicionar alternativa à pergunta 1" }).click();
  await expect(page.getByTestId("pergunta-editor").first().getByTestId("alternativa-editor")).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Adicionar alternativa à pergunta 1" })).toHaveCount(0);
  for (let i = 0; i < 19; i++) await page.getByRole("button", { name: "Adicionar pergunta" }).click();
  await expect(page.getByTestId("pergunta-editor")).toHaveCount(20);
  await expect(page.getByRole("button", { name: "Adicionar pergunta" })).toHaveCount(0);
  await expect(page.getByTestId("limite-perguntas")).toContainText("no máximo 20 perguntas");
});

test("falha ao salvar mantém tudo na tela e explica; aviso ao sair com alterações não salvas", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto(`/estudos/gerenciar/${estudoX2}/quiz`);
  await page.getByLabel("Enunciado da pergunta 1", { exact: true }).fill("Texto que não pode se perder");
  await page.route("**/estudos/gerenciar/**/quiz", (route) => (route.request().method() === "POST" ? route.abort("failed") : route.continue()));
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByTestId("erro-geral")).toContainText(/continua na tela|conexão/i);
  await expect(page.getByLabel("Enunciado da pergunta 1", { exact: true })).toHaveValue("Texto que não pode se perder");
  await page.unroute("**/estudos/gerenciar/**/quiz");
  // Aviso ao sair: tocar num link abre a confirmação.
  await page.getByRole("link", { name: "Voltar ao estudo" }).click();
  await expect(page.getByRole("dialog", { name: "Sair sem salvar?" })).toBeVisible();
  await page.getByRole("button", { name: "Continuar editando" }).click();
  await expect(page.getByLabel("Enunciado da pergunta 1", { exact: true })).toHaveValue("Texto que não pode se perder");
});

test("LY, PX e NM não veem a ação nem abrem o editor; o administrador cria em estudo geral", async ({ page }) => {
  for (const pessoa of [ly, px, nm]) {
    await page.context().clearCookies();
    await entrarCom(page, pessoa.email);
    await page.goto(`/estudos/gerenciar/${estudoX}/quiz`);
    await expect(page.getByTestId("editor-quiz")).toHaveCount(0);
    // Participante e membro sem ministério são levados ao início; o líder de OUTRO ministério vê "não disponível".
    if (page.url().includes(`/estudos/gerenciar/${estudoX}/quiz`)) {
      await expect(page.getByRole("heading", { level: 1, name: "Estudo não disponível" })).toBeVisible();
    }
  }
  await page.context().clearCookies();
  await entrarCom(page, adm.email);
  await page.goto(`/estudos/gerenciar/${estudoGeral}`);
  await page.getByRole("link", { name: "Adicionar quiz" }).click();
  await preencher(page, 1, "Pergunta geral?", ["Sim", "Não"], 1);
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByTestId("estado-cartao-quiz")).toContainText("Publicado");
});
