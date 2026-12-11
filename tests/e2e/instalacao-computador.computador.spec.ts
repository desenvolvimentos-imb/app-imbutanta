// Feature 025, computador: nada no Início e uma explicação curta em "Instalar o app", sem oferta de instalação. Dados FICTÍCIOS.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { abrirMenuDaPessoa, criarPessoaSemPendencias } from "./ajuda/navegacao";

test("sem convite no Início; 'Instalar o app' só explica", async ({ page }) => {
  const p = await criarPessoaSemPendencias("InstComputador");
  await entrarCom(page, p.email);
  await expect(page.getByRole("heading", { name: /^Olá/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Instale o app no seu aparelho" })).toHaveCount(0);
  await abrirMenuDaPessoa(page);
  await page.getByRole("link", { name: "Instalar o app" }).click();
  await expect(page.getByRole("heading", { name: "O guia é para celular e tablet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Instalar agora" })).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Passos para instalar" })).toHaveCount(0);
});
