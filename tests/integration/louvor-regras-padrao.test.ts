// T018: as regras padrão do Louvor existem em DUAS fontes: a migração (banco) e a constante do código
// (src/lib/louvor/regras-padrao.ts, usada pelo script local e pelos testes). Este teste confere que
// são IGUAIS, para o código e o banco nunca divergirem. Roda contra o Supabase local (seed).
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { lerRegra } from "@/lib/louvor/regras";
import { REGRAS_PADRAO_LOUVOR } from "@/lib/louvor/regras-padrao";

const LOUVOR_DO_SEED = "22222222-2222-2222-2222-222222222201";
const ESSENCIAIS = ["composicao_vocal", "dependencia_pessoas", "elegibilidade", "ordem_de_conflito", "uma_funcao_por_culto"];

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY"), servico: pega("SERVICE_ROLE_KEY") };
}

describe("regras padrão: código = banco", () => {
  it("listar_regras do Louvor do seed devolve exatamente as regras de regras-padrao.ts", async () => {
    const cfg = configLocal();
    const cliente = createClient(cfg.url, cfg.anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error: erroLogin } = await cliente.auth.signInWithPassword({ email: "lider@teste.local", password: "Senha1234" });
    expect(erroLogin).toBeNull();

    const { data, error } = await cliente.rpc("listar_regras", { p_ministerio: LOUVOR_DO_SEED });
    expect(error).toBeNull();
    const doBanco = (data as { codigo: string; tipo: string; classificacao: string; parametros: Record<string, unknown>; ordem: number }[]);

    // Cada regra do banco é válida para o motor.
    for (const r of doBanco) expect(() => lerRegra(r)).not.toThrow();

    const normalizar = (rs: typeof doBanco) =>
      [...rs].sort((a, b) => a.codigo.localeCompare(b.codigo))
        .map((r) => ({ codigo: r.codigo, tipo: r.tipo, classificacao: r.classificacao, parametros: r.parametros, ordem: r.ordem }));
    expect(normalizar(doBanco)).toEqual(normalizar([...REGRAS_PADRAO_LOUVOR]));
  });

  // 006: as regras padrão do código são a VERSÃO 1 do banco (publicada, vigente), inclusive a ordem, o
  // estado "ativa", a observação e as regras essenciais.
  it("a versão 1 do Louvor do seed é igual a REGRAS_PADRAO_LOUVOR, com as 5 essenciais marcadas", async () => {
    const cfg = configLocal();
    const admin = createClient(cfg.url, cfg.servico, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: versao, error: erroVersao } = await admin.from("versoes_regras")
      .select("id, numero, publicada_em, nota").eq("ministerio_id", LOUVOR_DO_SEED).eq("numero", 1).single();
    expect(erroVersao).toBeNull();
    expect(versao?.publicada_em).not.toBeNull();

    const { data, error } = await admin.from("regras_ministerio")
      .select("codigo, tipo, classificacao, parametros, ordem, ativa, observacao, essencial").eq("versao_id", versao!.id);
    expect(error).toBeNull();
    const doBanco = [...(data ?? [])].sort((a, b) => a.codigo.localeCompare(b.codigo));
    const doCodigo = [...REGRAS_PADRAO_LOUVOR].sort((a, b) => a.codigo.localeCompare(b.codigo));
    expect(doBanco.map((r) => ({ codigo: r.codigo, tipo: r.tipo, classificacao: r.classificacao, parametros: r.parametros, ordem: r.ordem, ativa: r.ativa, observacao: r.observacao }))).toEqual(
      doCodigo.map((r) => ({ codigo: r.codigo, tipo: r.tipo, classificacao: r.classificacao, parametros: r.parametros, ordem: r.ordem, ativa: true, observacao: null })),
    );
    expect(doBanco.filter((r) => r.essencial).map((r) => r.codigo)).toEqual(ESSENCIAIS);
  });
});
