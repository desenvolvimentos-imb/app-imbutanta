// Feature 019, manter: arquivar, reativar e excluir pela tela (sem apagar estudos); passo que volta a rascunho sai do progresso. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { clienteAdmin } from "./ajuda/admin";
import { criarEstudosEmLote, limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { clienteDa, criarTrilha, limparTrilhas } from "./ajuda/trilhas";

let m: MatrizEstudos;
let extra: string;

test.beforeAll(async () => {
  await limparTrilhas();
  await limparEstudos();
  m = await montarMatrizEstudos();
  [extra] = await criarEstudosEmLote(1, "Estudo extra de trilha");
});
test.afterAll(limparTrilhas);

test("arquivar some da lista do leitor; reativar volta; excluir pede confirmação e preserva o estudo", async ({ page }) => {
  const id = await criarTrilha(await clienteDa(m.atores.ADM.email), { nome: "Trilha mantida", estudos: [m.estudos.G2] });
  await entrarCom(page, m.atores.ADM.email);
  await page.goto(`/estudos/trilhas/gerenciar/${id}`);
  await page.getByRole("button", { name: "Arquivar: Trilha mantida" }).click();
  await expect(page.getByTestId("situacao-trilha")).toContainText(/Arquivado/i);
  await page.goto("/estudos/trilhas");
  await expect(page.getByText("Trilha mantida")).toHaveCount(0);

  await page.goto(`/estudos/trilhas/gerenciar/${id}`);
  await page.getByRole("button", { name: "Reativar: Trilha mantida" }).click();
  await expect(page.getByTestId("situacao-trilha")).toContainText(/Publicado/i);

  await page.getByRole("button", { name: "Excluir: Trilha mantida" }).click();
  await expect(page.getByText(/Os estudos e as conclusões de quem os estudou continuam como estão/)).toBeVisible();
  await page.getByRole("button", { name: "Confirmar exclusão definitiva" }).click();
  await page.waitForURL(/\/estudos\/trilhas\/gerenciar(\?.*)?$/);
  await expect(page.getByText("Trilha mantida")).toHaveCount(0);
  await page.goto(`/estudos/${m.estudos.G2}`);
  await expect(page.getByRole("heading", { name: m.titulos.G2 })).toBeVisible();
});

test("estudo que volta a rascunho sai da trilha e do cálculo: “1 passo disponível”; todos fora: sem passos", async ({ page }) => {
  const id = await criarTrilha(await clienteDa(m.atores.ADM.email), { nome: "Trilha mutável", estudos: [m.estudos.G2, extra] });
  const admin = clienteAdmin();
  await admin.from("estudos").update({ situacao: "rascunho" }).eq("id", extra);
  await entrarCom(page, m.atores.ENT.email);
  await page.goto(`/estudos/trilhas/${id}`);
  await expect(page.getByTestId("passos-disponiveis")).toContainText("1 passo disponível");
  await expect(page.getByTestId("passo-trilha")).toHaveCount(1);

  await admin.from("estudos").update({ situacao: "rascunho" }).eq("id", m.estudos.G2);
  await page.reload();
  await expect(page.getByTestId("trilha-sem-passos")).toBeVisible();
  await expect(page.getByText("0 de 0")).toHaveCount(0);
  await admin.from("estudos").update({ situacao: "publicado" }).in("id", [extra, m.estudos.G2]);
});
