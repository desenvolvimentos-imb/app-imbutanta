// T120 (História 8 da 005): nada da geração de escalas do Louvor aparece para quem não é líder do
// Louvor nem administrador. Só pessoas fictícias.
import { expect, test } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

const ID_MARTA = "11111111-1111-1111-1111-111111111103"; // membro@teste.local (seed): participante comum
// 037: as regras moram nos Ajustes; só o histórico delas tem tela. 027: "/louvor", "/cadastros", "/limitacoes", "/relatorio" e "/conferencia" viraram redirecionamentos; o destino decide (ver ministerio-redirecionamentos).
const TELAS = ["/gerar", "/regras/historico"];
const CAMINHOS = [...TELAS.map((t) => `/louvor${t}`), "/ajustes", "/resultado"];

test("participante comum recebe 404 em todas as telas do Louvor e não vê o atalho", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await c.admin.from("participacoes_ministerio").insert({ ministerio_id: c.ministerioId, perfil_id: ID_MARTA, papel: "participante" });
  await entrarCom(page, "membro@teste.local");

  await page.goto(`/ministerios/${c.ministerioId}`);
  await expect(page.getByRole("button", { name: "Nova escala" })).toHaveCount(0);

  for (const tela of CAMINHOS) {
    const resposta = await page.goto(`/ministerios/${c.ministerioId}${tela}`);
    expect(resposta?.status(), tela).toBe(404);
  }
});

test("líder de outro ministério também recebe 404", async ({ page }) => {
  const c = await criarLouvorDeTeste(1);
  // O Lucas (lider@teste.local) lidera o Louvor de teste; a Marta lidera outro ministério e não participa deste
  const { data: outro } = await c.admin.from("ministerios").insert({ nome: `Teste Outro ${c.sufixo}`, descricao: "" }).select("id").single();
  await c.admin.from("participacoes_ministerio").insert({ ministerio_id: outro!.id, perfil_id: ID_MARTA, papel: "lider" });
  await entrarCom(page, "membro@teste.local");
  for (const tela of CAMINHOS) {
    expect((await page.goto(`/ministerios/${c.ministerioId}${tela}`))?.status(), tela).toBe(404);
  }
});

test("o administrador acessa as telas do Louvor", async ({ page }) => {
  const c = await criarLouvorDeTeste(1);
  await entrarCom(page, "admin@teste.local");
  for (const tela of CAMINHOS) {
    expect((await page.goto(`/ministerios/${c.ministerioId}${tela}`))?.status(), tela).toBe(200);
  }
});

test("ministério que não é de geração (sem regras) não tem as telas, nem para o líder", async ({ page }) => {
  const c = await criarLouvorDeTeste(1);
  const { data: outro } = await c.admin.from("ministerios").insert({ nome: `Teste Sem Regras ${c.sufixo}`, descricao: "" }).select("id").single();
  await c.admin.from("participacoes_ministerio").insert({ ministerio_id: outro!.id, perfil_id: "11111111-1111-1111-1111-111111111102", papel: "lider" });
  await entrarCom(page, "lider@teste.local");
  for (const tela of ["/louvor/gerar", "/louvor/regras/historico", "/resultado"]) expect((await page.goto(`/ministerios/${outro!.id}${tela}`))?.status(), tela).toBe(404);
});
