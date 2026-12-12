// Feature 016, computador e acessibilidade: pergunta e imagem na mesma tela sem rolagem, axe (WCAG A/AA) nas telas com imagem,
// só teclado (abrir, fechar e voltar à pergunta com a resposta) e foco visível. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarQuizDireto, limparQuizzes, type QuizCriado } from "./ajuda/quiz";
import { criarImagemDireta } from "./ajuda/imagens-quiz";
import { focoVisivel, semViolacoes } from "./ajuda/notificacoes-acessibilidade";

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

test("no computador a pergunta e a imagem cabem na tela, sem rolar, e o axe não acusa nada", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  const figura = page.getByTestId("imagem-da-pergunta");
  await expect(figura.getByTestId("imagem-quiz")).toBeVisible();
  const altura = page.viewportSize()!.height;
  const ultima = await page.getByRole("radio", { name: "Alternativa 3 da pergunta 1 (QG2)" }).boundingBox();
  const imagem = await figura.boundingBox();
  expect(imagem!.y + imagem!.height).toBeLessThanOrEqual(altura);
  expect(ultima!.y + ultima!.height).toBeLessThanOrEqual(altura);
  // Sem esticar: a imagem não passa de 640 px (o tamanho do arquivo).
  expect(imagem!.width).toBeLessThanOrEqual(640);
  await semViolacoes(page, "pergunta com imagem (computador)");
});

test("só pelo teclado: abre a imagem, fecha e volta à pergunta com a resposta marcada, foco visível", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/${m.estudos.G2}/quiz`);
  const alt = page.getByRole("radio", { name: "Alternativa 2 da pergunta 1 (QG2)" });
  await alt.focus();
  await page.keyboard.press("Space");
  await expect(alt).toBeChecked();

  const ampliar = page.getByTestId("ampliar-imagem");
  await ampliar.focus();
  await focoVisivel(page);
  await page.keyboard.press("Enter");
  const dialogo = page.getByTestId("imagem-da-pergunta").getByTestId("dialogo-imagem");
  await expect(dialogo).toBeVisible();
  await semViolacoes(page, "imagem ampliada");
  await page.keyboard.press("Escape");
  await expect(dialogo).toBeHidden();
  await expect(ampliar).toBeFocused(); // o foco volta ao botão que abriu
  await expect(alt).toBeChecked();
});
