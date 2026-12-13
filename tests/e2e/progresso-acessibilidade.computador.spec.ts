// Feature 017, computador e acessibilidade: axe nas telas novas, botão por teclado com foco visível. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { focoVisivel, semViolacoes, tabAte } from "./ajuda/notificacoes-acessibilidade";

let m: MatrizEstudos;

test.beforeAll(async () => {
  await limparEstudos();
  m = await montarMatrizEstudos();
});

test("axe sem violações e botão de concluir por teclado com foco visível", async ({ page }) => {
  await entrarCom(page, m.atores.ENT.email);
  await page.goto(`/estudos/${m.estudos.G2}`);
  await tabAte(page, /Marcar como concluído/);
  await focoVisivel(page);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("estado-conclusao")).toBeVisible();
  await semViolacoes(page, "estudo concluído");
  for (const rota of ["/estudos", "/estudos/meu-progresso", "/estudos/meu-progresso/limpar", "/inicio"]) {
    await page.goto(rota);
    await semViolacoes(page, rota);
  }
});
