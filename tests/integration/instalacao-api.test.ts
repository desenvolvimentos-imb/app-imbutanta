// T013 (025): os contadores do guia de instalação pela API pública (PostgREST), com sessões REAIS. O pgTAP 177 e 178 provam a regra numa conexão; aqui prova que ela
// vale por onde o navegador e qualquer pessoa com a chave pública chegam: conta aprovada conta, visitante não, valores fora do previsto são recusados, a tabela é
// ilegível e só o administrador lê os totais.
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

const ATORES: SiglaDoAtorEstudo[] = ["ADM", "LX", "PX", "PEN"];

describe("instalação do app: contadores pela API pública", () => {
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

  const registrar = (cli: SupabaseClient, sistema = "android", navegador = "chrome", evento = "guia_visto") =>
    cli.rpc("registrar_evento_instalacao", { p_sistema: sistema, p_navegador: navegador, p_evento: evento });

  it("conta aprovada (participante, líder e administrador) conta", async () => {
    for (const sigla of ["PX", "LX", "ADM"] as const) {
      const r = await registrar(c[sigla]);
      expect(r.error).toBeNull();
      expect(typeof r.data).toBe("boolean");
    }
  });

  it("visitante e conta pendente não contam", async () => {
    expect((await registrar(visitante)).error).not.toBeNull();
    const pendente = await registrar(c.PEN);
    expect(pendente.error?.message).toContain("sem_permissao");
  });

  it("valores fora do previsto são recusados", async () => {
    expect((await registrar(c.PX, "windows")).error?.message).toContain("valor_invalido");
    expect((await registrar(c.PX, "ios", "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4)")).error?.message).toContain("valor_invalido");
    expect((await registrar(c.PX, "ios", "safari", "curtiu")).error?.message).toContain("valor_invalido");
  });

  it("a tabela é ilegível e inescrevível, até para o administrador", async () => {
    for (const cli of [visitante, c.PX, c.ADM]) {
      const leitura = await cli.from("instalacao_contadores").select("*");
      expect(leitura.error !== null || (leitura.data ?? []).length === 0).toBe(true);
      const escrita = await cli.from("instalacao_contadores").insert({ dia: "2026-12-10", sistema: "ios", navegador: "safari", evento: "guia_visto", total: 1 });
      expect(escrita.error).not.toBeNull();
    }
  });

  it("só o administrador lê os totais", async () => {
    const adm = await c.ADM.rpc("relatorio_instalacao_app");
    expect(adm.error).toBeNull();
    expect(Array.isArray(adm.data)).toBe(true);
    for (const cli of [c.LX, c.PX, c.PEN, visitante]) expect((await cli.rpc("relatorio_instalacao_app")).error).not.toBeNull();
  });

  it("o relatório só traz sistema, navegador, evento e total", async () => {
    const adm = await c.ADM.rpc("relatorio_instalacao_app");
    for (const linha of (adm.data ?? []) as Array<Record<string, unknown>>) expect(Object.keys(linha).sort()).toEqual(["evento", "navegador", "sistema", "total"]);
  });
});
