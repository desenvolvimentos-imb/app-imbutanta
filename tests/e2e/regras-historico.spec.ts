// T063 (006, História 4): o histórico das versões publicadas, "o que mudou" em relação à anterior e a
// restauração de uma versão antiga (cria a edição; a vigente só muda ao publicar). Celular emulado.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

/** Publica uma versão nova com o limite mensal em `valor` e a nota dada (pela tela). */
async function publicarComLimite(page: Page, ministerioId: string, valor: string, nota: string) {
  await page.goto(`/ministerios/${ministerioId}/louvor/regras`);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await page.getByRole("link", { name: /Editar regra: Limite de participações por pessoa/ }).click();
  await page.getByLabel("Limite de participações por pessoa no mês").fill(valor);
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText("1 regra alterada")).toBeVisible();
  await page.goto(`/ministerios/${ministerioId}/louvor/regras/publicar`);
  await page.getByLabel(/Nota da publicação/).fill(nota);
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByText(/publicada\./)).toBeVisible();
}

test("histórico em ordem, 'o que mudou' em texto e restauração da versão 1", async ({ page }) => {
  test.setTimeout(120_000);
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await publicarComLimite(page, c.ministerioId, "3", "Limite três");
  await publicarComLimite(page, c.ministerioId, "4", "Limite quatro");

  // Histórico: da mais recente para a mais antiga, com a vigente marcada
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/historico`);
  const itens = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: /Versão \d/ }) });
  await expect(itens).toHaveCount(3);
  await expect(itens.nth(0)).toContainText("Versão 3");
  await expect(itens.nth(0)).toContainText("Vigente");
  await expect(itens.nth(0)).toContainText("Limite quatro");
  await expect(itens.nth(1)).toContainText("Versão 2");
  await expect(itens.nth(2)).toContainText("Versão 1");

  // O que mudou da versão 2 para a 1, em texto legível
  await page.getByRole("link", { name: /Versão 2/ }).click();
  await expect(page.getByRole("heading", { name: "O que mudou em relação à versão 1" })).toBeVisible();
  await expect(page.getByText("limite de participações por pessoa no mês: de 2 para 3")).toBeVisible();
  // A versão 1 é a inicial
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/historico/1`);
  await expect(page.getByRole("heading", { name: "Versão inicial" })).toBeVisible();

  // Restaurar a versão 1: cria a edição; a vigente continua a 3
  await page.getByRole("button", { name: "Restaurar a versão 1" }).click();
  await expect(page.getByRole("heading", { name: "Versão em edição" })).toBeVisible();
  await expect(page.getByText(/a partir da versão 3/)).toBeVisible();
  await expect(page.getByText(/Regras: versão 3, de /)).toBeVisible();
  await expect(page.getByText(/O limite é de duas participações por pessoa no mês/)).toBeVisible(); // as regras da edição = versão 1

  // Com edição aberta, restaurar outra pede confirmação e não substitui antes
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/historico/2`);
  await page.getByRole("button", { name: "Restaurar a versão 2" }).click();
  await expect(page.getByText(/A versão em edição será substituída pelas regras da versão 2/)).toBeVisible();
  await page.getByRole("button", { name: "Substituir a edição pela versão 2" }).click();
  await expect(page.getByText(/O limite é de três participações por pessoa no mês/)).toBeVisible();

  // Publicar a restaurada cria a versão 4; as antigas continuam intactas
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras/publicar`);
  await page.getByLabel(/Nota da publicação/).fill("Restaura a versão 2");
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByText(/Versão 4 publicada/)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ has: page.getByRole("link", { name: /Versão \d/ }) })).toHaveCount(4);
});
