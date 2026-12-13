// 027 (história 5): Ajustes reúne nome e descrição, regras de geração (com "Mais"), exceções de acúmulo e desativar. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { ID_LUCAS } from "./ajuda/disponibilidade";
import { criarLouvorDeTeste } from "./ajuda/louvor";
import { entrarCom } from "./ajuda/login";

async function criarMinisterio() {
  const admin = clienteAdmin();
  const nome = `Teste Ajustes ${Date.now()}${Math.floor(Math.random() * 100)}`;
  const { data, error } = await admin.from("ministerios").insert({ nome, descricao: "Antes" }).select("id").single();
  if (error) throw error;
  await admin.from("participacoes_ministerio").insert({ ministerio_id: data.id, perfil_id: ID_LUCAS, papel: "lider" });
  return { id: data.id as string, nome };
}

test("administrador renomeia, desativa e reativa pelos Ajustes", async ({ page }) => {
  const m = await criarMinisterio();
  await entrarCom(page, "admin@teste.local");
  await page.goto(`/ministerios/${m.id}/ajustes`);
  await page.getByLabel("Nome do ministério").fill(`${m.nome} Novo`);
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText(/salv|atualiz/i).first()).toBeVisible();

  await page.getByRole("button", { name: "Desativar ministério" }).click();
  await page.getByRole("button", { name: "Confirmar desativação" }).click();
  await page.goto(`/ministerios/${m.id}/ajustes`);
  await expect(page.getByText(/Ministério desativado/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reativar ministério" })).toBeVisible();
});

test("líder vê nome e descrição só para leitura e não vê Desativar", async ({ page }) => {
  const m = await criarMinisterio();
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${m.id}/ajustes`);
  await expect(page.getByText("Só o administrador altera o nome e a descrição.")).toBeVisible();
  await expect(page.getByLabel("Nome do ministério")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Desativar ministério" })).toHaveCount(0);
  // Ministério sem geração: nada de regras
  await expect(page.getByRole("heading", { name: "Regras de geração" })).toHaveCount(0);
});

test("ministério com geração: regras de geração e exceções de acúmulo; Mais agrupa histórico, exportar e importar", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/ajustes`);
  await expect(page.getByRole("heading", { name: "Regras de geração" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Exceções de acúmulo" })).toBeVisible();
  await page.getByRole("link", { name: "Ver e editar as regras" }).click();
  await expect(page.getByRole("heading", { name: "Regras do Louvor" })).toBeVisible();
  await page.getByText("Mais", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Ver o histórico das versões" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Exportar as regras para uma IA" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Importar regras de uma IA" })).toBeVisible();
});
