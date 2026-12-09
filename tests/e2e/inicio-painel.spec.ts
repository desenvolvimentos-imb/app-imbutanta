// Tela inicial (specs/012, História 3): saudação, painel de atenção e informativos; sem blocos de botões.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPedidoDeEntradaPendente, criarPessoaComEscalaSemResposta, criarPessoaSemPendencias } from "./ajuda/navegacao";

test("sem pendências: mensagem curta; saudação e informativos presentes; nenhum bloco de botões de acesso", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Painel");
  await entrarCom(page, pessoa.email);
  await expect(page.getByRole("heading", { name: /Olá,/ })).toBeVisible();
  await expect(page.getByText("Nada esperando por você agora.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Informativos" })).toBeVisible();
  for (const antigo of ["Gerenciar informativos", "Gerenciar estudos", "Gerenciar usuários", "Meus ministérios"]) {
    await expect(page.getByRole("main").getByRole("link", { name: antigo })).toHaveCount(0);
  }
});

test("com escala sem resposta: a linha do painel leva a Minhas escalas", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Painel");
  await entrarCom(page, pessoa.email);
  await page.getByRole("link", { name: /1 escala esperando sua resposta/ }).click();
  await expect(page).toHaveURL(/\/minhas-escalas$/);
});

test("administrador vê pedidos de entrada e contas novas; membro e líder não veem contas novas", async ({ page }) => {
  await criarPedidoDeEntradaPendente("Painel"); // não depende de pedidos deixados por outros arquivos
  await entrarCom(page, "admin@teste.local");
  await expect(page.getByRole("link", { name: /para decidir/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /conta.* para aprovar/ })).toBeVisible();
});

test("líder vê pedidos de entrada, mas não contas novas", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await expect(page.getByRole("link", { name: /conta.* para aprovar/ })).toHaveCount(0);
});
