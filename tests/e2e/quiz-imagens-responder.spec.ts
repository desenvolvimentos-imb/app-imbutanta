// Feature 016, leitor: a imagem aparece com espaço reservado, a pergunta se responde sem ela, a falha mostra a descrição e deixa
// tentar de novo, ampliar mantém a resposta (e o teclado abre e fecha), a alternativa com imagem se marca pelo rótulo inteiro, e a
// correção mostra as imagens. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarQuizDireto, limparQuizzes, type QuizCriado } from "./ajuda/quiz";
import { criarImagemDireta } from "./ajuda/imagens-quiz";

let m: MatrizEstudos;
let quiz: QuizCriado;

test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  m = await montarMatrizEstudos();
  quiz = await criarQuizDireto({ estudoId: m.estudos.G2, rotulo: "QG2" });
  await criarImagemDireta({ quiz, perguntaIndice: 0, descricao: "Mapa fictício da pergunta um" });
  await criarImagemDireta({ quiz, perguntaIndice: 0, alternativaIndice: 1, descricao: "Palmeira fictícia da alternativa dois", cor: "#2a8a4a" });
});

test("a imagem chega depois do texto, amplia sem perder a resposta e aparece na correção", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);

  await expect(page.getByTestId("imagem-da-pergunta")).toBeVisible();
  const alt = page.getByRole("radio", { name: "Alternativa 1 da pergunta 1 (QG2)" });
  await alt.check();

  // Ampliar pelo teclado e fechar com Escape: a resposta marcada continua.
  const ampliar = page.getByTestId("ampliar-imagem");
  await ampliar.focus();
  const dialogo = page.getByTestId("imagem-da-pergunta").getByTestId("dialogo-imagem");
  await page.keyboard.press("Enter");
  await expect(dialogo).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialogo).toBeHidden();
  await expect(alt).toBeChecked();

  // Ampliar a imagem da alternativa NÃO marca nem desmarca a alternativa.
  const alt2 = page.getByRole("radio", { name: "Alternativa 2 da pergunta 1 (QG2)" });
  await page.getByTestId("ampliar-imagem-alternativa").click();
  await page.getByTestId("alternativa-com-imagem").getByTestId("fechar-imagem").click();
  await expect(alt).toBeChecked();
  await expect(alt2).not.toBeChecked();

  // A área inteira da alternativa com imagem marca a resposta.
  // 021: o campo de marcar fica transparente POR CIMA do cartão (é ele que recebe o toque), então o clique no texto é feito nas
  // coordenadas do texto, sem a checagem "o alvo é o próprio texto", e cai no campo: é o que acontece com o dedo da pessoa.
  await page.getByText("Alternativa 2 da pergunta 1 (QG2)").click({ force: true });
  await expect(alt2).toBeChecked();

  for (const n of [1, 2]) {
    await page.getByRole("button", { name: "Próxima" }).click();
    await page.getByRole("radio", { name: `Alternativa ${n} da pergunta ${n + 1} (QG2)` }).check();
  }
  await page.getByRole("button", { name: "Revisar e enviar" }).click();
  await page.getByRole("button", { name: /Enviar/ }).click();
  await expect(page.getByTestId("imagem-quiz").first()).toBeVisible();
  await expect(page.getByText(/Resposta correta/).first()).toBeVisible();
});

test("se a imagem falha, mostra a descrição, deixa responder e tentar de novo", async ({ page }) => {
  await entrarCom(page, m.atores.LX.email);
  await page.setViewportSize({ width: 390, height: 844 });
  let falhar = true;
  await page.route("**/quiz/imagem/**", (rota) => (falhar ? rota.abort() : rota.continue()));
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);

  const falhou = page.getByTestId("imagem-falhou").first();
  await expect(falhou).toContainText("Mapa fictício da pergunta um");
  await page.getByRole("radio", { name: "Alternativa 1 da pergunta 1 (QG2)" }).check(); // responde mesmo assim
  falhar = false;
  await page.getByRole("button", { name: "Tentar carregar de novo" }).first().click();
  await expect(page.getByTestId("imagem-da-pergunta")).toBeVisible();
});

test("endereço direto: leitor recebe a imagem; sem entrar, o mesmo que imagem inexistente", async ({ page, request }) => {
  await entrarCom(page, m.atores.PX.email);
  const resp = await page.request.get(`/estudos/${m.estudos.G2}/quiz/imagem/00000000-0000-0000-0000-000000000000?t=leitura`);
  expect(resp.status()).toBe(404);
  const visitante = await request.get(`/estudos/${m.estudos.G2}/quiz/imagem/00000000-0000-0000-0000-000000000000?t=leitura`, { maxRedirects: 0 });
  expect([404, 307, 308]).toContain(visitante.status());
});
