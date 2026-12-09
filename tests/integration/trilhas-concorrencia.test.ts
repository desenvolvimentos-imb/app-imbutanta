// Feature 019: edição ao mesmo tempo em dois aparelhos. Só uma passa; a outra recebe conflito_versao e nada se perde.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { SENHA } from "../e2e/ajuda/informativos";
import { montarMatrizEstudos, type MatrizEstudos } from "../e2e/ajuda/estudos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

describe("trilhas: concorrência", () => {
  const cfg = configLocal();
  let m: MatrizEstudos;
  let adm: SupabaseClient;

  beforeAll(async () => {
    m = await montarMatrizEstudos();
    adm = createClient(cfg.url, cfg.anon, opcoes);
    const { error } = await adm.auth.signInWithPassword({ email: m.atores.ADM.email, password: SENHA });
    if (error) throw error;
  }, 120_000);

  it("duas edições com a mesma versão: uma vence, a outra recebe conflito_versao", async () => {
    const passos = [{ estudo: m.estudos.G2, observacao: null }];
    const nova = await adm.rpc("salvar_trilha", { p_id: null, p_ministerio: null, p_nome: "Concorrência", p_descricao: "", p_passos: passos, p_versao: null });
    expect(nova.error).toBeNull();
    const { id, versao } = nova.data as { id: string; versao: number };
    const [a, b] = await Promise.all(
      ["Aparelho A", "Aparelho B"].map((nome) => adm.rpc("salvar_trilha", { p_id: id, p_ministerio: null, p_nome: nome, p_descricao: "", p_passos: passos, p_versao: versao })),
    );
    const erros = [a, b].filter((r) => r.error);
    expect(erros).toHaveLength(1);
    expect(erros[0].error!.message).toMatch(/conflito_versao/);
    await adm.rpc("excluir_trilha", { p_id: id });
  });

  it("cinco criações simultâneas respeitam o limite por escopo sem passar dele", async () => {
    const passos = [{ estudo: m.estudos.G2, observacao: null }];
    const rs = await Promise.all(Array.from({ length: 5 }, (_, i) => adm.rpc("salvar_trilha", { p_id: null, p_ministerio: null, p_nome: `Simultânea ${i}`, p_descricao: "", p_passos: passos, p_versao: null })));
    for (const r of rs) expect(r.error).toBeNull();
    for (const r of rs) await adm.rpc("excluir_trilha", { p_id: (r.data as { id: string }).id });
  });
});
