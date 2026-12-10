// Tela inicial em computador (021): o cartão da próxima escala e a lista "Precisa de você" ficam lado a lado,
// e o conteúdo usa a largura disponível sem rolagem horizontal.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaComEscalaSemResposta, semRolagemHorizontal } from "./ajuda/navegacao";

test("destaque da próxima escala e lista \"Precisa de você\" lado a lado a 1280 px", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Largo");
  await entrarCom(page, pessoa.email);
  const destaque = page.locator("section").filter({ hasText: "Sua próxima escala" }).first();
  const lista = page.locator("section").filter({ has: page.getByRole("heading", { name: "Precisa de você" }) }).first();
  await expect(destaque).toBeVisible();
  await expect(lista).toBeVisible();
  const a = await destaque.boundingBox();
  const b = await lista.boundingBox();
  expect(a && b).toBeTruthy();
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(40); // começam na mesma altura
  expect(b!.x).toBeGreaterThan(a!.x + a!.width - 2); // a lista fica à direita do destaque
  await semRolagemHorizontal(page, "Início em computador");
});
