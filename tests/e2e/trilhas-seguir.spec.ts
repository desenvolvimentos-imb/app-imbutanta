// Feature 019, o leitor segue uma trilha: lista, passos, Continuar, aviso no estudo, trilha concluída, “Comece por aqui” e dispensar. Só dados fictícios.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarEstudosEmLote, limparEstudos, montarMatrizEstudos, type MatrizEstudos } from "./ajuda/estudos";
import { clienteDa, criarTrilha, limparTrilhas } from "./ajuda/trilhas";

let m: MatrizEstudos;
let trilhaId: string;
let extra: string; // segundo estudo publicado da igreja (a matriz só tem um: G2)

test.beforeAll(async () => {
  await limparTrilhas();
  await limparEstudos();
  m = await montarMatrizEstudos();
  [extra] = await criarEstudosEmLote(1, "Estudo extra de trilha");
  const adm = await clienteDa(m.atores.ADM.email);
  trilhaId = await criarTrilha(adm, { nome: "Primeiros passos", estudos: [m.estudos.G2, extra], observacao: "Leia antes do encontro" });
  const r = await adm.rpc("marcar_comece_por_aqui", { p_trilha: trilhaId, p_marcar: true });
  if (r.error) throw r.error;
});

test.afterAll(limparTrilhas);

test("lista, passos na ordem, Continuar e aviso no estudo; concluir tudo mostra Trilha concluída", async ({ page }) => {
  await entrarCom(page, m.atores.ENT.email);
  await page.goto("/estudos/trilhas");
  const item = page.getByTestId("item-trilha").filter({ hasText: "Primeiros passos" });
  await expect(item).toContainText("0 de 2");

  await item.click();
  await expect(page.getByTestId("passo-trilha")).toHaveCount(2);
  await expect(page.getByTestId("passo-trilha").first()).toContainText("Leia antes do encontro");
  await page.getByTestId("continuar-trilha").click();
  await expect(page).toHaveURL(new RegExp(`/estudos/${m.estudos.G2}`));
  await expect(page.getByTestId("alerta-trilhas")).toContainText("Primeiros passos");
  await expect(page.getByTestId("alerta-trilhas")).toContainText("passo 1 de 2");

  // A ordem é só sugestão: conclui o segundo passo primeiro.
  await page.goto(`/estudos/${extra}`);
  await page.getByTestId("botao-conclusao").click();
  await expect(page.getByTestId("estado-conclusao")).toBeVisible();
  await page.goto(`/estudos/trilhas/${trilhaId}`);
  await expect(page.getByTestId("progresso-trilha-texto")).toContainText("1 de 2");

  await page.goto(`/estudos/${m.estudos.G2}`);
  await page.getByTestId("botao-conclusao").click();
  await expect(page.getByTestId("estado-conclusao")).toBeVisible();
  await page.goto(`/estudos/trilhas/${trilhaId}`);
  await expect(page.getByText("Trilha concluída").first()).toBeVisible();
});

test("Comece por aqui na tela inicial: aparece, leva à trilha, pode ser dispensado e não volta", async ({ page }) => {
  await entrarCom(page, m.atores.REB.email);
  await page.goto("/inicio");
  const cartao = page.getByTestId("comece-por-aqui");
  await expect(cartao).toContainText("Primeiros passos");
  await expect(page.getByTestId("comece-por-aqui-progresso")).toContainText("0 de 2");
  await cartao.getByRole("link").first().click();
  await expect(page).toHaveURL(new RegExp(`/estudos/trilhas/${trilhaId}`));

  await page.goto("/inicio");
  await page.getByRole("button", { name: /Dispensar/ }).click();
  await expect(page.getByTestId("comece-por-aqui")).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("comece-por-aqui")).toHaveCount(0);
});

test("quem não pode ler o estudo não vê o título dele dentro da trilha de ministério", async ({ page }) => {
  const lx = await clienteDa(m.atores.LX.email);
  const id = await criarTrilha(lx, { nome: "Só do ministério X", ministerio: m.ministerios.X.id, estudos: [m.estudos.G2, m.estudos.X2] });
  await entrarCom(page, m.atores.NM.email);
  await page.goto("/estudos/trilhas");
  await expect(page.getByText("Só do ministério X")).toHaveCount(0);
  await page.goto(`/estudos/trilhas/${id}`);
  await expect(page.getByText(m.titulos.X2)).toHaveCount(0);
});
