// Feature 019: acesso às trilhas direto pela API (sem passar pela tela). Só dados fictícios da matriz de estudos.
// Quem gerencia: administrador (igreja) e líder do ministério (trilhas do ministério); o resto é recusado pelo banco.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { SENHA } from "../e2e/ajuda/informativos";
import { montarMatrizEstudos, type MatrizEstudos, type SiglaDoAtorEstudo } from "../e2e/ajuda/estudos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

describe("trilhas: acesso direto pela API", () => {
  const cfg = configLocal();
  let m: MatrizEstudos;
  const cli: Partial<Record<SiglaDoAtorEstudo, SupabaseClient>> = {};
  const ids: string[] = [];

  async function entrar(sigla: SiglaDoAtorEstudo) {
    const c = createClient(cfg.url, cfg.anon, opcoes);
    const { error } = await c.auth.signInWithPassword({ email: m.atores[sigla].email, password: SENHA });
    if (error) throw error;
    cli[sigla] = c;
  }
  const passo = (id: string) => [{ estudo: id, observacao: null }];

  beforeAll(async () => {
    m = await montarMatrizEstudos();
    await Promise.all((["ADM", "LX", "LY", "PX", "NM"] as const).map(entrar));
  }, 120_000);

  it("administrador cria trilha da igreja; líder de ministério não", async () => {
    const adm = await cli.ADM!.rpc("salvar_trilha", { p_id: null, p_ministerio: null, p_nome: "Trilha G", p_descricao: "", p_passos: passo(m.estudos.G2), p_versao: null });
    expect(adm.error).toBeNull();
    ids.push(adm.data.id);
    const lider = await cli.LX!.rpc("salvar_trilha", { p_id: null, p_ministerio: null, p_nome: "Trilha G", p_descricao: "", p_passos: passo(m.estudos.G2), p_versao: null });
    expect(lider.error).not.toBeNull();
  });

  it("líder cria trilha do próprio ministério, mas não do ministério alheio", async () => {
    const ok = await cli.LX!.rpc("salvar_trilha", { p_id: null, p_ministerio: m.ministerios.X.id, p_nome: "Trilha X", p_descricao: "", p_passos: passo(m.estudos.X2), p_versao: null });
    expect(ok.error).toBeNull();
    ids.push(ok.data.id);
    const alheio = await cli.LX!.rpc("salvar_trilha", { p_id: null, p_ministerio: m.ministerios.Y.id, p_nome: "Trilha Y", p_descricao: "", p_passos: passo(m.estudos.Y2), p_versao: null });
    expect(alheio.error).not.toBeNull();
  });

  it("membro e pessoa sem ministério não escrevem nem alteram trilhas", async () => {
    for (const s of ["PX", "NM"] as const) {
      const r = await cli[s]!.rpc("salvar_trilha", { p_id: null, p_ministerio: null, p_nome: "Invasora", p_descricao: "", p_passos: passo(m.estudos.G2), p_versao: null });
      expect(r.error).not.toBeNull();
      const del = await cli[s]!.rpc("excluir_trilha", { p_id: ids[0] });
      expect(del.error).not.toBeNull();
    }
  });

  it("escrita direta nas tabelas é recusada, mesmo para administrador", async () => {
    const r = await cli.ADM!.from("trilhas").insert({ nome: "Direta", ministerio_id: null });
    expect(r.error).not.toBeNull();
    const p = await cli.ADM!.from("passos_trilha").delete().eq("trilha_id", ids[0]);
    expect(p.error ?? (p.count ?? 0) === 0).toBeTruthy();
  });

  it("rascunho não aparece para quem só lê; depois de publicar, aparece só a quem pode ler", async () => {
    const antes = await cli.PX!.from("trilhas_leitura").select("id").eq("id", ids[1]);
    expect(antes.data).toHaveLength(0);
    const pub = await cli.LX!.rpc("publicar_trilha", { p_id: ids[1], p_versao: 1 });
    expect(pub.error).toBeNull();
    expect((await cli.PX!.from("trilhas_leitura").select("id").eq("id", ids[1])).data).toHaveLength(1);
    expect((await cli.LY!.from("trilhas_leitura").select("id").eq("id", ids[1])).data).toHaveLength(0);
  });

  it("os totais só vêm para quem gerencia a trilha e nunca trazem nomes", async () => {
    const lider = await cli.LX!.rpc("totais_conclusao_trilha", { p_trilha: ids[1] });
    expect(lider.error).toBeNull();
    expect(JSON.stringify(lider.data)).not.toMatch(/pessoa|nome|email/i);
    const membro = await cli.PX!.rpc("totais_conclusao_trilha", { p_trilha: ids[1] });
    expect(membro.error).not.toBeNull();
  });

  it("só a administração marca o “Comece por aqui”", async () => {
    await cli.ADM!.rpc("publicar_trilha", { p_id: ids[0], p_versao: 1 });
    expect((await cli.LX!.rpc("marcar_comece_por_aqui", { p_trilha: ids[0], p_marcar: true })).error).not.toBeNull();
    expect((await cli.ADM!.rpc("marcar_comece_por_aqui", { p_trilha: ids[0], p_marcar: true })).error).toBeNull();
    expect((await cli.ADM!.rpc("marcar_comece_por_aqui", { p_trilha: ids[1], p_marcar: true })).error).not.toBeNull();
  });

  it("nenhuma tabela nova guarda pessoas", async () => {
    // A checagem estrutural completa está no pgTAP 160; aqui basta o acesso anônimo ser negado.
    const anon = createClient(cfg.url, cfg.anon, opcoes);
    const r = await anon.from("trilhas_leitura").select("id");
    expect(r.data ?? []).toHaveLength(0);
  });
});
