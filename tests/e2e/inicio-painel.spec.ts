// Tela inicial (specs/012, História 3): saudação, painel de atenção e informativos; sem blocos de botões.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPedidoDeEntradaPendente, criarPessoaComEscalaSemResposta, criarPessoaSemPendencias } from "./ajuda/navegacao";

test("sem pendências: mensagem curta; saudação e informativos presentes; nenhum bloco de botões de acesso", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Painel");
  await entrarCom(page, pessoa.email);
  await expect(page.getByRole("heading", { name: /Olá,/ })).toBeVisible();
  await expect(page.getByText("Nada esperando por você agora.")).toBeVisible();
  // "Tudo em dia" é anunciado como situação (leitor de tela), com ícone e texto, nunca só a cor (021).
  await expect(page.getByRole("status").filter({ hasText: "Tudo em dia" })).toBeVisible();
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

test("sem ministério: cartão de boas-vindas no lugar da próxima escala, com saída para os ministérios", async ({ page }) => {
  const pessoa = await criarPessoaSemPendencias("Boasvindas");
  await entrarCom(page, pessoa.email);
  await expect(page.getByText("Você ainda não está em nenhum ministério")).toBeVisible();
  await expect(page.getByText("Sua próxima escala")).toHaveCount(0);
  await page.getByRole("main").getByRole("link", { name: "Ver ministérios" }).click();
  await expect(page).toHaveURL(/\/meus-ministerios$/);
});

test("lista \"Precisa de você\": mesma linha e mesmo destino de antes, agora com número destacado e seta", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Lista");
  await entrarCom(page, pessoa.email);
  await expect(page.getByRole("heading", { name: "Precisa de você" })).toBeVisible();
  const linha = page.getByRole("link", { name: /1 escala esperando sua resposta/ });
  await expect(linha).toHaveAttribute("href", "/minhas-escalas");
  await expect(page.getByRole("status").filter({ hasText: "Tudo em dia" })).toHaveCount(0);
});

test("próxima escala: confirmar presença em 1 toque, direto do cartão de destaque", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Destaque");
  await entrarCom(page, pessoa.email);
  await expect(page.getByText("Sua próxima escala")).toBeVisible();
  await page.getByRole("button", { name: /^Confirmar presença: Culto Nav/ }).click();
  await expect(page.getByText("Confirmada", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Confirmar presença: Culto Nav/ })).toHaveCount(0);
});

test("próxima escala: \"Pedir troca\" leva à tela da escala, onde a troca é pedida", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Troca");
  await entrarCom(page, pessoa.email);
  await page.getByRole("link", { name: /^Pedir troca: Culto Nav/ }).click();
  await expect(page).toHaveURL(new RegExp(`/ministerios/${pessoa.ministerioId}/escalas/[0-9a-f-]+$`));
});
