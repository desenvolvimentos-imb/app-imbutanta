// Feature 019, o que a liderança vê: só totais, sem nomes; leitor comum não vê totais. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { clienteDa, criarTrilha, limparTrilhas } from "./ajuda/trilhas";

let m: MatrizEstudos;
let id: string;

test.beforeAll(async () => {
  await limparTrilhas();
  await limparEstudos();
  m = await montarMatrizEstudos();
  id = await criarTrilha(await clienteDa(m.atores.ADM.email), { nome: "Trilha com totais", estudos: [m.estudos.G2] });
});
test.afterAll(limparTrilhas);

test("administrador vê total sem nomes; o leitor comum nem alcança a gestão", async ({ page }) => {
  const pessoas = await clienteDa(m.atores.PX.email);
  await pessoas.rpc("marcar_conclusao_estudo", { p_estudo: m.estudos.G2 });
  await entrarCom(page, m.atores.ADM.email);
  await page.goto(`/estudos/trilhas/gerenciar/${id}`);
  const texto = page.getByTestId("totais-trilha-texto");
  await expect(texto).toBeVisible();
  await expect(texto).toContainText(/de \d+ pessoas? conclu|Poucas pessoas para exibir totais/);
  await expect(page.getByTestId("totais-trilha")).not.toContainText(m.atores.PX.email);

  await entrarCom(page, m.atores.PX.email);
  await page.goto(`/estudos/trilhas/gerenciar/${id}`);
  await expect(page.getByTestId("totais-trilha")).toHaveCount(0);
});
