// Feature 016: o texto vem antes da imagem — com a imagem atrasada, a pergunta já pode ser respondida e o espaço está reservado.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { criarQuizDireto, limparQuizzes } from "./ajuda/quiz";
import { criarImagemDireta } from "./ajuda/imagens-quiz";

let m: MatrizEstudos;
test.beforeAll(async () => {
  await limparEstudos();
  await limparQuizzes();
  m = await montarMatrizEstudos();
  const q = await criarQuizDireto({ estudoId: m.estudos.G2, rotulo: "QG2" });
  await criarImagemDireta({ quiz: q });
});

test("com a imagem atrasada: enunciado e alternativas já respondem e a tela não pula", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/quiz/imagem/**", async (rota) => {
    await new Promise((r) => setTimeout(r, 6000));
    await rota.continue();
  });
  await page.goto(`/estudos/${m.estudos.G2}/quiz`, { waitUntil: "domcontentloaded" }); // a imagem atrasa o evento "load": não se espera por ele
  const alt = page.getByRole("radio", { name: "Alternativa 2 da pergunta 1 (QG2)" });
  await alt.check();
  await expect(alt).toBeChecked();
  const caixa = page.getByTestId("imagem-da-pergunta").locator("[data-estado]");
  await expect(caixa).toHaveAttribute("data-estado", "carregando");
  const antes = await alt.boundingBox();
  await expect(caixa).toHaveAttribute("data-estado", "ok", { timeout: 15_000 });
  const depois = await alt.boundingBox();
  expect(Math.abs(depois!.y - antes!.y)).toBeLessThan(2); // reservado: nada se mexe quando a imagem chega
});
