// Feature 035: o administrador liga as funções do ministério nos Ajustes; a aba Escalas vira Cultos; o líder vê as funções sem poder mudar.
// As funções de um ministério só (ordem e músicas) NÃO são salvas aqui: sairiam do Louvor do seed, de que outros testes dependem.
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarEventoDeTeste, dataEmDias } from "./apoio/agenda";

const ID_LUCAS = "11111111-1111-1111-1111-111111111102";

test("funções do ministério: quem liga, a troca avisada e a aba Cultos", async ({ page }) => {
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const { data: m, error } = await admin.from("ministerios").insert({ nome: `Funções ${sufixo}`, descricao: "" }).select("id").single();
  if (error) throw error;
  await admin.from("participacoes_ministerio").insert({ ministerio_id: m.id, perfil_id: ID_LUCAS, papel: "lider" });
  const titulo = `Culto das funções ${sufixo}`;
  const culto = await criarEventoDeTeste({ titulo, tipo: "culto", data: dataEmDias(5), horaInicio: "19:00" });
  const abas = page.getByRole("navigation", { name: "Seções do ministério" });

  try {
    await entrarCom(page, "admin@teste.local");
    await page.goto(`/ministerios/${m.id}/ajustes`);
    await expect(abas.getByRole("link", { name: "Escalas" })).toBeVisible();
    // Função que hoje é de outro: avisa antes de salvar.
    await page.getByRole("checkbox", { name: "Cuida das músicas" }).check();
    await expect(page.getByText(/Ao salvar, “Cuida das músicas” sai de Louvor/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Salvar e trocar" })).toBeVisible();
    await page.getByRole("checkbox", { name: "Cuida das músicas" }).uncheck();
    await page.getByRole("checkbox", { name: "Serve nos cultos" }).check();
    await page.getByRole("button", { name: "Salvar funções" }).click();
    await expect(abas.getByRole("link", { name: "Cultos" })).toBeVisible();

    await sairDoApp(page);
    await entrarCom(page, "lider@teste.local");
    await page.goto(`/ministerios/${m.id}`);
    const lista = page.getByTestId("culto-do-ministerio");
    await expect(lista.first().getByTestId("item-escala")).toBeVisible(); // o próximo culto já vem aberto
    await expect(lista.filter({ hasText: titulo })).toContainText("Falta");
    const ferramentas = page.getByRole("region", { name: "Ferramentas" });
    await expect(ferramentas.getByRole("link", { name: /Consultas de disponibilidade/ })).toBeVisible();
    await expect(ferramentas.getByRole("link", { name: /Modelos de culto/ })).toHaveCount(0);
    await page.goto(`/ministerios/${m.id}/ajustes`);
    await expect(page.getByText("Só o administrador altera.")).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Serve nos cultos" })).toHaveCount(0);
  } finally {
    await culto.limpar();
    await admin.from("ministerios").update({ serve_no_culto: false, ativo: false }).eq("id", m.id);
  }
});
