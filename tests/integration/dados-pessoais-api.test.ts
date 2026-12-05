// 013 / T063: quem lê sexo e telefone, pela API pública (PostgREST) com sessões REAIS, contra o Supabase local. A regra completa está no
// pgTAP 116; este teste prova que ela também vale por onde o navegador e qualquer pessoa com a chave pública chegam.
// Atores do seed (todas FICTÍCIAS): Ana (administradora), Lucas (líder do Louvor e do Teatro), Marta (participante comum do Louvor),
// Paulo (pendente, sem dados) e o visitante sem login.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const SENHA = "Senha1234";
const LOUVOR = "22222222-2222-2222-2222-222222222201";
const RECEPCAO = "22222222-2222-2222-2222-222222222202";
const ID_MARTA = "11111111-1111-1111-1111-111111111103";

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

describe("sexo e telefone pela API pública", () => {
  const cfg = configLocal();
  const visitante = createClient(cfg.url, cfg.anon, opcoes);
  const clientes = {} as Record<"ANA" | "LUCAS" | "MARTA" | "PAULO", SupabaseClient>;

  beforeAll(async () => {
    const contas = { ANA: "admin@teste.local", LUCAS: "lider@teste.local", MARTA: "membro@teste.local", PAULO: "pendente@teste.local" } as const;
    for (const [sigla, email] of Object.entries(contas)) {
      const c = createClient(cfg.url, cfg.anon, opcoes);
      const { error } = await c.auth.signInWithPassword({ email, password: SENHA });
      if (error) throw error;
      clientes[sigla as keyof typeof clientes] = c;
    }
  });

  it("a tabela dados_pessoais é fechada para todos, inclusive para a própria pessoa e para o administrador", async () => {
    for (const c of [clientes.ANA, clientes.LUCAS, clientes.MARTA, clientes.PAULO, visitante]) {
      const r = await c.from("dados_pessoais").select("*");
      expect(r.error?.code).toBe("42501");
      expect(r.data ?? null).toBeNull();
    }
    const escrita = await clientes.MARTA.from("dados_pessoais").insert({ perfil_id: ID_MARTA, sexo: "masculino" });
    expect(escrita.error?.code).toBe("42501");
  });

  it("listar_contatos_ministerio: administrador e líder do ministério recebem; participante comum e pendente, nada", async () => {
    const quantidade = async (c: SupabaseClient, ministerio: string) => {
      const r = await c.rpc("listar_contatos_ministerio", { p_ministerio: ministerio });
      expect(r.error).toBeNull();
      return (r.data as unknown[]).length;
    };
    expect(await quantidade(clientes.ANA, LOUVOR)).toBeGreaterThan(10);
    expect(await quantidade(clientes.LUCAS, LOUVOR)).toBeGreaterThan(10);
    expect(await quantidade(clientes.MARTA, LOUVOR)).toBe(0);
    expect(await quantidade(clientes.PAULO, LOUVOR)).toBe(0);
  });

  it("líder de outro ministério e ministério inexistente: zero linhas, sem revelar nada", async () => {
    const lucas = await clientes.LUCAS.rpc("listar_contatos_ministerio", { p_ministerio: RECEPCAO });
    expect(lucas.error).toBeNull();
    expect(lucas.data).toEqual([]);
    const inexistente = await clientes.ANA.rpc("listar_contatos_ministerio", { p_ministerio: "00000000-0000-0000-0000-000000000000" });
    expect(inexistente.error).toBeNull();
    expect(inexistente.data).toEqual([]);
  });

  it("visitante sem login não executa as funções de contatos", async () => {
    const a = await visitante.rpc("listar_contatos_ministerio", { p_ministerio: LOUVOR });
    const b = await visitante.rpc("listar_contatos_aprovados");
    expect(a.error?.code).toBe("42501");
    expect(b.error?.code).toBe("42501");
  });

  it("listar_contatos_aprovados: só o administrador recebe", async () => {
    const ana = await clientes.ANA.rpc("listar_contatos_aprovados");
    expect(ana.error).toBeNull();
    expect((ana.data as unknown[]).length).toBeGreaterThan(10);
    for (const c of [clientes.LUCAS, clientes.MARTA, clientes.PAULO]) {
      const r = await c.rpc("listar_contatos_aprovados");
      expect(r.error).toBeNull();
      expect(r.data).toEqual([]);
    }
  });

  it("cada pessoa lê só os próprios dados; a pendente sem dados recebe vazio", async () => {
    const marta = await clientes.MARTA.rpc("ver_meus_dados");
    expect(marta.error).toBeNull();
    expect(marta.data.sexo).toBe("feminino");
    expect(marta.data.telefone_e164).toBe("+5511956730103");
    const paulo = await clientes.PAULO.rpc("ver_meus_dados");
    expect(paulo.data.sexo ?? null).toBeNull();
    expect(paulo.data.telefone_e164 ?? null).toBeNull();
  });

  it("listar_participantes e buscar_pessoas não trazem sexo nem telefone, para ninguém", async () => {
    for (const c of [clientes.ANA, clientes.LUCAS, clientes.MARTA]) {
      const lista = await c.rpc("listar_participantes", { p_ministerio: LOUVOR });
      expect(lista.error).toBeNull();
      expect(JSON.stringify(lista.data)).not.toMatch(/sexo|telefone|\+55/i);
      const busca = await c.rpc("buscar_pessoas", { p_ministerio: RECEPCAO, p_termo: "Pessoa" });
      expect(JSON.stringify(busca.data)).not.toMatch(/sexo|telefone|\+55/i);
    }
  });

  it("a tabela perfis não ganhou sexo nem telefone, nem a coluna é legível por quem não deve", async () => {
    const r = await clientes.MARTA.from("perfis").select("*").eq("id", ID_MARTA).single();
    expect(Object.keys(r.data ?? {}).join(",")).not.toMatch(/sexo|telefone/);
  });
});
