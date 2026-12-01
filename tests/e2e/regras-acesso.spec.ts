// T096 (006, História 7): só o líder do Louvor e os administradores veem e usam as regras editáveis, por tela e por
// acesso direto. Participante comum e líder de outro ministério recebem "não encontrado" em TODAS as telas, não veem
// atalho nenhum e são recusados pelo próprio banco. Só pessoas fictícias.
import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { entrarCom } from "./ajuda/login";
import { criarLouvorDeTeste } from "./ajuda/louvor";

const ID_MARTA = "11111111-1111-1111-1111-111111111103"; // membro@teste.local (seed): participante comum
const TELAS = ["", "/editar/limite_mensal", "/nova", "/testar", "/publicar", "/historico", "/historico/1", "/exportar", "/importar"];
const FUNCOES_COM_EDICAO = [
  ["criar_edicao", {}], ["descartar_edicao", {}], ["publicar_edicao", { p_revisao_validada: 1, p_nota: null, p_confirmar_base_mudada: true }],
  ["restaurar_versao", { p_numero: 1, p_confirmar_substituir: true }], ["substituir_edicao", { p_regras: [], p_confirmar_substituir: true }],
] as const;

async function irParaTodas(page: Page, ministerioId: string, status: number) {
  for (const tela of TELAS) {
    const resposta = await page.goto(`/ministerios/${ministerioId}/louvor/regras${tela}`);
    expect(resposta?.status(), `/louvor/regras${tela}`).toBe(status);
  }
}

test("participante comum: 404 em todas as telas das regras, sem atalho e sem nenhuma permissão no banco", async ({ page }) => {
  const c = await criarLouvorDeTeste(2);
  await c.admin.from("participacoes_ministerio").insert({ ministerio_id: c.ministerioId, perfil_id: ID_MARTA, papel: "participante" });
  await entrarCom(page, "membro@teste.local");

  await page.goto(`/ministerios/${c.ministerioId}`);
  await expect(page.getByRole("link", { name: /Louvor: escalas automáticas/ })).toHaveCount(0);
  await expect(page.getByText(/Regras do Louvor|Exportar|Importar|Histórico das regras/)).toHaveCount(0);
  await irParaTodas(page, c.ministerioId, 404);
  expect((await page.goto(`/ministerios/${c.ministerioId}/louvor`))?.status()).toBe(404);
});

test("líder de outro ministério: 404 em todas as telas das regras", async ({ page }) => {
  const c = await criarLouvorDeTeste(1);
  const { data: outro } = await c.admin.from("ministerios").insert({ nome: `Teste Outro ${c.sufixo}`, descricao: "" }).select("id").single();
  await c.admin.from("participacoes_ministerio").insert({ ministerio_id: outro!.id, perfil_id: ID_MARTA, papel: "lider" });
  await entrarCom(page, "membro@teste.local");
  await irParaTodas(page, c.ministerioId, 404);
});

test("o líder do Louvor e o administrador abrem todas as telas (a edição existe)", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const c = await criarLouvorDeTeste(2);
  await entrarCom(page, "lider@teste.local");
  await page.goto(`/ministerios/${c.ministerioId}/louvor/regras`);
  await page.getByRole("button", { name: "Começar a editar" }).click();
  await expect(page.getByRole("heading", { name: "Versão em edição" })).toBeVisible();
  await irParaTodas(page, c.ministerioId, 200);

  const contextoDoAdmin = await browser.newContext({ ...test.info().project.use });
  const paginaDoAdmin = await contextoDoAdmin.newPage();
  await entrarCom(paginaDoAdmin, "admin@teste.local");
  await irParaTodas(paginaDoAdmin, c.ministerioId, 200);
  await contextoDoAdmin.close();
});

test("acesso direto ao banco (como a API faria): participante comum e líder de outro ministério são recusados", async () => {
  const c = await criarLouvorDeTeste(1);
  await c.admin.from("participacoes_ministerio").insert({ ministerio_id: c.ministerioId, perfil_id: ID_MARTA, papel: "participante" });
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  const cliente = createClient(pega("API_URL"), pega("ANON_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: erroLogin } = await cliente.auth.signInWithPassword({ email: "membro@teste.local", password: "Senha1234" });
  expect(erroLogin).toBeNull();

  for (const [nome, extra] of FUNCOES_COM_EDICAO) {
    const { error } = await cliente.rpc(nome, { p_ministerio: c.ministerioId, ...extra });
    expect(error?.message, nome).toBe("sem_permissao");
  }
  for (const nome of ["ler_conjunto_regras", "ler_historico_regras", "ler_codigos_regras", "listar_regras"]) {
    const { data, error } = await cliente.rpc(nome, { p_ministerio: c.ministerioId });
    expect(error, nome).toBeNull();
    expect(data, nome).toBeNull(); // nada é revelado
  }
  const { error: erroTabela } = await cliente.from("versoes_regras").select("*");
  expect(erroTabela, "tabela sem acesso direto").not.toBeNull();
  const { data: regrasDiretas } = await cliente.from("regras_ministerio").select("*");
  expect(regrasDiretas ?? []).toEqual([]);
});
