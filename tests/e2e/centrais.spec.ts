// Centrais do ministério (specs/012, História 5), reorganizadas na 027: a raiz do ministério é a aba Escalas, com as três abas.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

test("página do ministério com geração: o mês, as abas e as ferramentas para quem gerencia", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}`);
  await expect(page.getByRole("navigation", { name: "Mês das escalas" }).getByRole("heading", { level: 2 })).toBeVisible();
  const abas = page.getByRole("navigation", { name: "Seções do ministério" });
  for (const aba of ["Escalas", "Equipe", "Ajustes"]) await expect(abas.getByRole("link", { name: aba })).toBeVisible();
  await expect(page.getByRole("link", { name: /Consultas de disponibilidade/ })).toBeVisible();
});

test("participante comum só vê o que pode usar (nada de Nova escala nem de geração)", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, c.pessoas[0].email);
  await page.goto(`/ministerios/${c.ministerioId}`);
  await expect(page.getByRole("link", { name: /Nova escala|Escala para outro evento|^Montar|Perguntar a disponibilidade/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ajustes" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Equipe" })).toBeVisible();
});

test("Participações do mês: todas as pessoas, inclusive com zero", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/resultado`);
  await expect(page.getByRole("heading", { name: "Participações do mês", level: 1 })).toBeVisible();
  const pessoa = page.getByRole("listitem").filter({ hasText: c.pessoas[0].nome });
  await expect(pessoa).toContainText("0 participações");
});
