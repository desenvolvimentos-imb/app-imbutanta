// Feature 019, computador e acessibilidade: axe nas telas de trilhas e operação por teclado. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarEstudosEmLote, limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { clienteDa, criarTrilha, limparTrilhas } from "./ajuda/trilhas";
import { focoVisivel, semViolacoes, tabAte } from "./ajuda/notificacoes-acessibilidade";

let m: MatrizEstudos;
let trilhaId: string;

test.beforeAll(async () => {
  await limparTrilhas();
  await limparEstudos();
  m = await montarMatrizEstudos();
  const [extra] = await criarEstudosEmLote(1, "Estudo extra de trilha");
  trilhaId = await criarTrilha(await clienteDa(m.atores.ADM.email), { nome: "Trilha acessível", estudos: [m.estudos.G2, extra] });
});
test.afterAll(limparTrilhas);

test("axe sem violações nas telas de leitura e de gestão; Continuar por teclado", async ({ page }) => {
  await entrarCom(page, m.atores.ENT.email);
  for (const rota of ["/estudos/trilhas", `/estudos/trilhas/${trilhaId}`]) {
    await page.goto(rota);
    await semViolacoes(page, rota);
  }
  await tabAte(page, /Continuar/);
  await focoVisivel(page);
  await expect(page.getByRole("progressbar").first()).toHaveAttribute("aria-valuetext", /.+/);

  await entrarCom(page, m.atores.ADM.email);
  for (const rota of ["/estudos/trilhas/gerenciar", "/estudos/trilhas/gerenciar/novo?escopo=geral", `/estudos/trilhas/gerenciar/${trilhaId}`]) {
    await page.goto(rota);
    await semViolacoes(page, rota);
  }
});
