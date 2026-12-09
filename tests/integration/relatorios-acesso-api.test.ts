// T021 (020): quem chama os relatórios pela API pública (PostgREST), com sessões REAIS contra o Supabase local. O pgTAP 161 prova a regra numa conexão; aqui prova que ela vale
// por onde o navegador e qualquer pessoa com a chave pública chegam. Líder de X só vê X; líder de Y só Y; participante e visitante nada; a tabela de saídas é ilegível.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { montarMatrizEstudos, type MatrizEstudos, type SiglaDoAtorEstudo } from "../e2e/ajuda/estudos";
import { SENHA } from "../e2e/ajuda/informativos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

const ATORES: SiglaDoAtorEstudo[] = ["ADM", "LX", "LY", "PX"];
const PERIODO = { p_de: "2026-12-01", p_ate: "2026-12-31" };

describe("relatórios: acesso pela API pública", () => {
  const cfg = configLocal();
  let m: MatrizEstudos;
  const c = {} as Record<SiglaDoAtorEstudo, SupabaseClient>;
  const visitante = createClient(cfg.url, cfg.anon, opcoes);

  beforeAll(async () => {
    m = await montarMatrizEstudos();
    for (const sigla of ATORES) {
      const cli = createClient(cfg.url, cfg.anon, opcoes);
      const { error } = await cli.auth.signInWithPassword({ email: m.atores[sigla].email, password: SENHA });
      if (error) throw error;
      c[sigla] = cli;
    }
  });

  const resumo = (cli: SupabaseClient, ministerio: string) => cli.rpc("relatorio_resumo", { p_ministerio: ministerio, ...PERIODO });

  it("líder de X lê X e é recusado em Y; líder de Y o inverso", async () => {
    expect((await resumo(c.LX, m.ministerios.X.id)).error).toBeNull();
    expect((await resumo(c.LX, m.ministerios.Y.id)).error).not.toBeNull();
    expect((await resumo(c.LY, m.ministerios.Y.id)).error).toBeNull();
    expect((await resumo(c.LY, m.ministerios.X.id)).error).not.toBeNull();
  });

  it("a recusa é a mesma para ministério alheio e para ministério que não existe", async () => {
    const alheio = await resumo(c.LX, m.ministerios.Y.id);
    const inexistente = await resumo(c.LX, "00000000-0000-0000-0000-000000000000");
    expect(alheio.error?.message).toBe(inexistente.error?.message);
  });

  it("administrador lê qualquer ministério e a visão geral", async () => {
    expect((await resumo(c.ADM, m.ministerios.X.id)).error).toBeNull();
    expect((await resumo(c.ADM, m.ministerios.Y.id)).error).toBeNull();
    expect((await c.ADM.rpc("relatorio_visao_geral", PERIODO)).error).toBeNull();
  });

  it("participante comum não lê nenhuma função de relatório", async () => {
    expect((await resumo(c.PX, m.ministerios.X.id)).error).not.toBeNull();
    expect((await c.PX.rpc("relatorio_pendencias", { p_ministerio: m.ministerios.X.id })).error).not.toBeNull();
    expect((await c.PX.rpc("relatorio_equilibrio", { p_ministerio: m.ministerios.X.id, ...PERIODO })).error).not.toBeNull();
    expect((await c.PX.rpc("relatorio_visao_geral", PERIODO)).error).not.toBeNull();
  });

  it("líder não vê a visão geral", async () => {
    expect((await c.LX.rpc("relatorio_visao_geral", PERIODO)).error).not.toBeNull();
  });

  it("visitante sem login não executa nenhuma função", async () => {
    expect((await resumo(visitante, m.ministerios.X.id)).error).not.toBeNull();
    expect((await visitante.rpc("relatorio_visao_geral", PERIODO)).error).not.toBeNull();
  });

  it("período de mais de 12 meses é recusado pelo banco", async () => {
    const { error } = await c.ADM.rpc("relatorio_resumo", { p_ministerio: m.ministerios.X.id, p_de: "2025-01-01", p_ate: "2026-12-31" });
    expect(error).not.toBeNull();
  });

  it("a tabela de saídas não é legível por ninguém, nem pelo administrador", async () => {
    for (const cli of [c.ADM, c.LX, c.PX, visitante]) {
      const { data, error } = await cli.from("saidas_ministerio").select("*");
      expect(error !== null || (data ?? []).length === 0).toBe(true);
    }
  });
});
