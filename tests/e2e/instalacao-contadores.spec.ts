// Feature 025: os contadores anônimos. O envio que falha não muda nada para a pessoa; o administrador vê o cartão em Relatórios; o líder não. Dados FICTÍCIOS.
import { expect, test } from "@playwright/test";
import { guiaPronto, UA } from "./ajuda/instalacao";
import { entrarCom } from "./ajuda/login";
import { criarPessoaSemPendencias } from "./ajuda/navegacao";
import { limparEstudos, montarMatrizEstudos } from "./ajuda/estudos";

test.use({ userAgent: UA.androidChrome });

test("envio de contador falhando não altera o guia, nem mostra erro", async ({ page }) => {
  const p = await criarPessoaSemPendencias("InstFalha");
  await entrarCom(page, p.email);
  await page.route("**/instalar", (rota) => (rota.request().headers()["next-action"] ? rota.abort() : rota.continue()));
  await page.goto("/instalar");
  await guiaPronto(page);
  await expect(page.getByRole("heading", { name: "Instalar no Android, pelo Chrome" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Passos para instalar" })).toBeVisible();
  await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
});

test("o administrador vê o cartão 'Instalação do app' com totais por sistema e navegador; o líder não", async ({ page }) => {
  await limparEstudos();
  const m = await montarMatrizEstudos();
  // uma visita ao guia do administrador gera o contador "guia visto" (Android · Chrome)
  await entrarCom(page, m.atores.ADM.email);
  await page.goto("/instalar");
  await guiaPronto(page);
  await page.waitForTimeout(800);
  await page.goto("/relatorios");
  const cartao = page.getByTestId("cartao-instalacao-app");
  await expect(cartao).toBeVisible();
  await expect(cartao.getByText("Guias vistos").first()).toBeVisible();
  await expect(cartao.getByText("Instalações confirmadas", { exact: true })).toBeVisible();
  await expect(cartao.getByRole("row", { name: /Android · Chrome/ })).toBeVisible();
  await expect(cartao.getByText(/contadores anônimos/)).toBeVisible();

  await page.context().clearCookies();
  await entrarCom(page, m.atores.LX.email);
  await page.goto("/relatorios");
  await expect(page.getByRole("heading", { name: "Relatórios", level: 1 })).toBeVisible();
  await expect(page.getByTestId("cartao-instalacao-app")).toHaveCount(0);
});
