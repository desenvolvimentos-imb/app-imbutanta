// T115 (História 7 da 005) e T047 (006): a tela "Regras do Louvor" mostra, em português, as regras obrigatórias
// e as preferências da versão vigente; SEM edição aberta não há como editar nada (só "Começar a editar");
// participante comum não acessa. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

const ID_MARTA = "11111111-1111-1111-1111-111111111103"; // membro@teste.local (seed)

test("o líder lê as regras em português; sem edição aberta, nenhuma regra tem link de editar", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/ajustes`);
  await page.getByRole("link", { name: "Ver e editar as regras" }).click();

  await expect(page.getByRole("heading", { name: "Regras do Louvor", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Obrigatórias" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Preferências" })).toBeVisible();
  // Texto com os parâmetros reais
  await expect(page.getByText(/O limite é de duas participações por pessoa no mês/)).toBeVisible();
  await expect(page.getByText(/formam sempre dois vocais femininos e um masculino/)).toBeVisible();
  await expect(page.getByText(/no máximo uma vez por mês/)).toBeVisible();
  await expect(page.getByText(/Só é escalada a pessoa que marcou “disponível”/)).toBeVisible();
  // Os ministros do mês e as restrições do mês são explicados à parte
  await expect(page.getByRole("heading", { name: "Definidas a cada geração" })).toBeVisible();
  // A versão vigente aparece, e a única ação é começar uma edição (a vigente nunca é editada direto)
  await expect(page.getByRole("heading", { name: "Versão vigente" })).toBeVisible();
  await expect(page.getByText(/Regras: versão 1, de /)).toBeVisible();
  await expect(page.getByRole("button", { name: "Começar a editar" })).toBeVisible();
  await expect(page.locator("main").getByRole("button")).toHaveCount(1);
  await expect(page.locator("main").getByRole("link", { name: /Editar regra|remover/i })).toHaveCount(0);
});

test("participante comum não acessa as regras", async ({ page }) => {
  const c = await criarLouvorDeTeste(1);
  await c.admin.from("participacoes_ministerio").insert({ ministerio_id: c.ministerioId, perfil_id: ID_MARTA, papel: "participante" });
  await entrarCom(page, "membro@teste.local");
  expect((await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`))?.status()).toBe(404);
});
