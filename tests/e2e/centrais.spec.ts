// Centrais do ministério (specs/012, História 5), reorganizadas na 027: a raiz do ministério é a aba Escalas, com as três abas.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

test("página do ministério: aba Escalas com um único Nova escala para quem gerencia", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}`);
  await expect(page.getByRole("heading", { name: "Escalas", level: 2, exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Nova escala" })).toBeVisible();
  const abas = page.getByRole("navigation", { name: "Seções do ministério" });
  for (const aba of ["Escalas", "Equipe", "Ajustes"]) await expect(abas.getByRole("link", { name: aba })).toBeVisible();
  await expect(page.getByRole("link", { name: /Consultas de disponibilidade/ })).toBeVisible();
});

test("participante comum só vê o que pode usar (nada de Nova escala nem de geração)", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, c.pessoas[0].email);
  await page.goto(`/ministerios/${c.ministerioId}`);
  await expect(page.getByRole("button", { name: "Nova escala" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Nova escala" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Gerar a partir da disponibilidade/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ajustes" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Equipe" })).toBeVisible();
});

test("Resultado do mês: as três visões numa só tela, com o selo do mês", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/resultado`);
  await expect(page.getByRole("heading", { name: "Resultado do mês", level: 1 })).toBeVisible();
  const visoes = page.getByRole("navigation", { name: "Visões do resultado" });
  for (const v of ["Conferência", "Relatório", "Limitações"]) await expect(visoes.getByRole("link", { name: v })).toBeVisible();
  await visoes.getByRole("link", { name: "Limitações" }).click();
  await expect(page).toHaveURL(/visao=limitacoes/);
  await expect(page.getByText("Nenhuma geração feita ainda.")).toBeVisible();
});
