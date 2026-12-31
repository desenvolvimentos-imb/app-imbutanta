// 027 (história 5): Ajustes reúne nome e descrição, as regras em frases e os combinados com pessoas (037) e desativar. Só pessoas fictícias.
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
  await expect(page.getByText(/Ministério desativado/)).toBeVisible(); // espera a ação terminar antes de sair da tela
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
  await expect(page.getByRole("heading", { name: "Como a escala é montada" })).toHaveCount(0);
});

test("ministério com geração: as regras em frases e os combinados na própria tela, sem exportar nem importar", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/ajustes`);
  await expect(page.getByRole("heading", { name: "Como a escala é montada" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Cada pessoa serve até/ })).toContainText("2 vezes no mês");
  await expect(page.getByRole("button", { name: /^Ministro e vocais/ })).toContainText("2 mulheres e 1 homem");
  await page.getByText("O que sempre vale").click();
  await expect(page.getByText(/Quem tem a função como principal vem primeiro/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Combinados com pessoas" })).toBeVisible();
  await expect(page.getByRole("main").getByText(/Exportar|Importar|JSON/)).toHaveCount(0);
});
