// Abas de seção e ações da área, em celular (specs/012, História 4).
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarPessoaComEscalaSemResposta, criarPessoaSemPendencias } from "./ajuda/navegacao";

const abas = (page: import("@playwright/test").Page, nome: RegExp) => page.getByRole("navigation", { name: nome });

test("Escalas: três abas, a atual destacada, e cada uma leva ao endereço de antes", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/minhas-escalas");
  const nav = abas(page, /Abas de Escalas/);
  await expect(nav.getByRole("link")).toHaveText([/^Minhas escalas/, /^Pedidos de troca/, /^Disponibilidade/]);
  await expect(nav.getByRole("link", { name: /^Minhas escalas/ })).toHaveAttribute("aria-current", "page");
  await nav.getByRole("link", { name: /^Pedidos de troca/ }).click();
  await expect(page).toHaveURL(/\/pedidos-de-troca$/);
  await expect(abas(page, /Abas de Escalas/).getByRole("link", { name: /^Pedidos de troca/ })).toHaveAttribute("aria-current", "page");
  await abas(page, /Abas de Escalas/).getByRole("link", { name: /^Disponibilidade/ }).click();
  await expect(page).toHaveURL(/\/disponibilidade$/);
});

test("Ministérios, Informativos e Estudos: abas com os mesmos endereços de hoje", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/meus-ministerios");
  await abas(page, /Abas de Ministérios/).getByRole("link", { name: "Todos os ministérios" }).click();
  await expect(page).toHaveURL(/\/ministerios$/);
  await page.goto("/informativos");
  await abas(page, /Abas de Informativos/).getByRole("link", { name: "Arquivados" }).click();
  await expect(page).toHaveURL(/\/informativos\/arquivados$/);
  await page.goto("/estudos");
  await abas(page, /Abas de Estudos/).getByRole("link", { name: "Arquivados" }).click();
  await expect(page).toHaveURL(/\/estudos\/arquivados$/);
});

test("telas internas não mostram abas (quem orienta é o Voltar)", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/conta");
  await expect(page.getByRole("navigation", { name: /^Abas de/ })).toHaveCount(0);
});

test("indicador por aba: Minhas escalas mostra a pendência com texto para leitor de tela", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Abas");
  await entrarCom(page, pessoa.email);
  await page.goto("/pedidos-de-troca");
  await expect(abas(page, /Abas de Escalas/).getByRole("link", { name: /^Minhas escalas/ })).toContainText("1 pendência");
  await expect(abas(page, /Abas de Escalas/).getByRole("link", { name: /^Disponibilidade/ })).not.toContainText("pendência");
});

test("quem gerencia vê Novo e Gerenciar dentro de Informativos e Estudos; membro comum não", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  for (const [area, novo] of [["informativos", "Novo informativo"], ["estudos", "Novo estudo"]] as const) {
    await page.goto(`/${area}`);
    await expect(page.getByRole("link", { name: novo })).toBeVisible();
    await page.getByRole("link", { name: "Gerenciar", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${area}/gerenciar$`));
  }
});

test("membro que não lidera nada não vê Novo nem Gerenciar", async ({ page }) => {
  // Pessoa nova: o membro do seed pode ter virado líder em outros testes.
  await entrarCom(page, (await criarPessoaSemPendencias("Comum")).email);
  for (const area of ["informativos", "estudos"]) {
    await page.goto(`/${area}`);
    await expect(page.getByRole("link", { name: "Gerenciar", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Novo (informativo|estudo)/ })).toHaveCount(0);
  }
});

test("o indicador de Escalas diminui na hora depois de responder, sem recarregar", async ({ page }) => {
  const pessoa = await criarPessoaComEscalaSemResposta("Atualiza");
  await entrarCom(page, pessoa.email);
  await page.goto("/minhas-escalas");
  const escalas = page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: /^Escalas/ });
  await expect(escalas).toContainText("1 pendência");
  await page.getByRole("button", { name: /^Confirmar presença/ }).click();
  await expect(escalas).not.toContainText("pendência");
});
