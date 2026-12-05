// Centrais do ministério e do Louvor (specs/012, História 5), em celular.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

test("página do ministério: grupos com Nova escala e Gerar escalas direto para quem gerencia", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}`);
  await expect(page.getByRole("heading", { name: "Escalas", level: 2, exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Nova escala/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Gerar escalas/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Funções e aptidões/ })).toBeVisible();
});

test("participante comum só vê o que pode usar (nada de Nova escala nem Gerar escalas)", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, c.pessoas[0].email);
  await page.goto(`/ministerios/${c.ministerioId}`);
  await expect(page.getByRole("link", { name: /Nova escala/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Gerar escalas/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Ver escalas do ministério/ })).toBeVisible();
});

test("central do Louvor: dois grupos (Montar a escala e Configurar) com as seis opções", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor`);
  await expect(page.getByRole("heading", { name: "Montar a escala", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Configurar", level: 2 })).toBeVisible();
  for (const opcao of [/Gerar escalas/, /Conferência do mês/, /Relatório de participações/, /Regras do Louvor/, /Limitações da última geração/, /Cadastros de apoio/]) {
    await expect(page.getByRole("main").getByRole("link", { name: opcao })).toBeVisible();
  }
});
