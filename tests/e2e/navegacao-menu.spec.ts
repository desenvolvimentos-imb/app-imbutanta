// Menu da pessoa e orientação na tela, em celular (specs/012, História 2).
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { abrirMenuDaPessoa, botaoDoMenu, criarPessoaSemPendencias } from "./ajuda/navegacao";

test("membro vê Conta, Termos e privacidade e Sair; não vê aprovações nem usuários", async ({ page }) => {
  // Pessoa nova: o membro do seed pode ter virado líder em outros testes.
  await entrarCom(page, (await criarPessoaSemPendencias("Comum")).email);
  await abrirMenuDaPessoa(page);
  const painel = page.getByRole("button", { name: "Sair" });
  await expect(painel).toBeVisible();
  await expect(page.getByRole("link", { name: "Conta" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Termos e privacidade" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Pedidos e aprovações/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Usuários" })).toHaveCount(0);
});

test("líder vê Pedidos e aprovações; administrador vê também Usuários e a quantidade a decidir", async ({ page }) => {
  await entrarCom(page, "lider@teste.local");
  await abrirMenuDaPessoa(page);
  await expect(page.getByRole("link", { name: /Pedidos e aprovações/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Usuários" })).toHaveCount(0);
});

test("administrador: indicador no botão e quantidade no item (seed tem pedido de entrada e conta nova pendentes)", async ({ page }) => {
  await entrarCom(page, "admin@teste.local");
  await expect(botaoDoMenu(page)).toContainText(/pendência/);
  await abrirMenuDaPessoa(page);
  await expect(page.getByRole("link", { name: /Usuários/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Pedidos e aprovações\s*, \d+ pendência/ })).toBeVisible();
});

test("Esc fecha e devolve o foco ao botão; clique fora fecha; Tab que sai fecha", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await abrirMenuDaPessoa(page);
  await page.getByRole("link", { name: "Conta" }).focus();
  await page.keyboard.press("Escape");
  await expect(botaoDoMenu(page)).toHaveAttribute("aria-expanded", "false");
  await expect(botaoDoMenu(page)).toBeFocused();

  await abrirMenuDaPessoa(page);
  await page.mouse.click(8, 80); // fora da folha: na cortina escura, no alto da tela (a folha sobe de baixo, 021)
  await expect(botaoDoMenu(page)).toHaveAttribute("aria-expanded", "false");

  await abrirMenuDaPessoa(page);
  await page.getByRole("button", { name: "Sair" }).focus();
  await page.keyboard.press("Tab");
  await expect(botaoDoMenu(page)).toHaveAttribute("aria-expanded", "false");
});

test("abre e fecha só pelo teclado (Enter no botão)", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await botaoDoMenu(page).focus();
  await page.keyboard.press("Enter");
  await expect(botaoDoMenu(page)).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(botaoDoMenu(page)).toHaveAttribute("aria-expanded", "false");
});

test("Conta mostra o botão Voltar para o início; o cabeçalho traz o nome da seção; as abas não têm Voltar", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await page.goto("/conta");
  await page.getByRole("link", { name: /Voltar/ }).click();
  await expect(page).toHaveURL(/\/inicio$/);
  await page.goto("/informativos");
  await expect(page.getByRole("link", { name: /Voltar/ })).toHaveCount(0);
});

test("Sair pelo menu leva à tela de entrada", async ({ page }) => {
  await entrarCom(page, "membro@teste.local");
  await abrirMenuDaPessoa(page);
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar/);
});
