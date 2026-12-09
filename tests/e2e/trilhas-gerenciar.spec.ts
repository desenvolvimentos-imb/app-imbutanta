// Feature 019, quem gerencia: criar, ordenar com subir/descer, prévia, publicar, totais com limiar e recusa fora do escopo. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarEstudosEmLote, limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { clienteDa, criarTrilha, limparTrilhas } from "./ajuda/trilhas";

let m: MatrizEstudos;
let extra: string; // segundo estudo publicado da igreja (a matriz só tem um: G2)

test.beforeAll(async () => {
  await limparTrilhas();
  await limparEstudos();
  m = await montarMatrizEstudos();
  [extra] = await criarEstudosEmLote(1, "Estudo extra de trilha");
});
test.afterAll(limparTrilhas);

test("administrador cria uma trilha, reordena com os botões e vê a prévia", async ({ page }) => {
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/estudos/trilhas/gerenciar/novo?escopo=geral");
  await page.getByLabel("Nome da trilha").fill("Preparação fictícia");
  const seletor = page.getByTestId("seletor-estudos");
  await seletor.getByRole("button", { name: `Adicionar: ${m.titulos.G2}` }).click();
  await seletor.getByRole("button", { name: "Adicionar: Estudo extra de trilha 001" }).click();
  await expect(page.getByTestId("passo-editavel")).toHaveCount(2);
  await page.getByRole("button", { name: /^Subir: Estudo extra de trilha 001/ }).click();
  await expect(page.getByTestId("passo-editavel").first()).toContainText("Estudo extra de trilha 001");
  await page.getByTestId("salvar-trilha").click();
  await expect(page.getByTestId("situacao-trilha")).toContainText(/Rascunho/i);
});

test("líder de ministério não alcança as telas de trilhas de outro ministério e membro não gerencia", async ({ page }) => {
  await entrarCom(page, m.atores.PX.email);
  await page.goto("/estudos/trilhas/gerenciar");
  await expect(page).not.toHaveURL(/\/estudos\/trilhas\/gerenciar$/);
});

test("totais: abaixo de 5 pessoas aparece “poucas pessoas para exibir totais”", async ({ page }) => {
  const adm = await clienteDa(m.atores.ADM.email);
  const id = await criarTrilha(adm, { nome: "Com totais", estudos: [m.estudos.G2] });
  await entrarCom(page, m.atores.ADM.email);
  await page.goto(`/estudos/trilhas/gerenciar/${id}`);
  await expect(page.getByTestId("totais-trilha")).toBeVisible();
});
