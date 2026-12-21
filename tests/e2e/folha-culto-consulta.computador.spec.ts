import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { emailFolha, idFolha, prepararFolhasE2e, senhaFolha } from "./apoio/folha-culto";

test("ordem e escalas ficam lado a lado no computador", async ({ page }) => {
  const massa = prepararFolhasE2e("vazio");
  try {
    await entrarCom(page, emailFolha(1), senhaFolha);
    await page.goto(`/agenda/${idFolha(51)}/folha`);
    const ordem = page.getByRole("region", { name: "Ordem do culto" });
    const escalas = page.getByRole("region", { name: "Escalas do culto" });
    await expect(ordem.getByText("Momento fictício 1", { exact: true })).toBeVisible();
    await expect(escalas.getByText("Ministério Folha B")).toBeVisible();
    const caixaOrdem = (await ordem.boundingBox())!;
    const caixaEscalas = (await escalas.boundingBox())!;
    expect(caixaEscalas.x).toBeGreaterThanOrEqual(caixaOrdem.x + caixaOrdem.width);
    expect(caixaEscalas.y).toBe(caixaOrdem.y);
  } finally {
    massa.limpar();
  }
});
