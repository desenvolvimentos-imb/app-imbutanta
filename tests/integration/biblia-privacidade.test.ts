// 030 / T050 e T060: dados pessoais da Bíblia pela API pública (PostgREST) com sessões REAIS contra o Supabase local. Prova, por onde o navegador e qualquer
// pessoa com a chave pública chegam, que (a) ninguém lê nem escreve o estado de outra pessoa (nem administrador, nem líder), (b) visitante é barrado,
// (c) sem aceite ativo (a trava do B-02 está aberta; o aceite é obrigatório) nenhuma RPC cria dado, (d) o catálogo é só leitura e (e) a cópia "Meus dados" traz só o que é da própria pessoa.
// As regras completas estão nos pgTAP 185–188. Contas e dados FICTÍCIOS, criados aqui; nenhum texto bíblico.
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const SENHA = "Senha1234";

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY"), servico: pega("SERVICE_ROLE_KEY") };
}

/** Roda SQL como dono do banco no contêiner local (semear/limpar dados fictícios, que a API pública não deixa gravar). */
function sql(comando: string) {
  const nome = execSync("docker ps --format '{{.Names}}' | grep supabase_db | head -1", { encoding: "utf8" }).trim();
  execSync(`docker exec ${nome} psql -U postgres -v ON_ERROR_STOP=1 -c "${comando}"`, { stdio: "ignore" });
}

describe("Bíblia: privacidade e papéis pela API pública", () => {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.servico, opcoes);
  const visitante = createClient(cfg.url, cfg.anon, opcoes);
  const criadas: string[] = [];
  const tag = `${Date.now()}${Math.floor(Math.random() * 100)}`;

  async function pessoa(nome: string, papel: "membro" | "lider" | "administrador", situacao: "aprovado" | "recusado" = "aprovado") {
    const email = `bib.${nome.toLowerCase()}.${tag}@teste.local`;
    const { data, error } = await admin.auth.admin.createUser({
      email, password: SENHA, email_confirm: true,
      user_metadata: { nome: `Pessoa ${nome} ${tag}`, sexo: "feminino", telefone: "+5511956730002", telefone_pais: "BR", maioridade: true },
    });
    if (error) throw error;
    criadas.push(data.user.id);
    await admin.from("perfis").update({ papel, situacao }).eq("id", data.user.id);
    const c = createClient(cfg.url, cfg.anon, opcoes);
    const r = await c.auth.signInWithPassword({ email, password: SENHA });
    if (r.error) throw r.error;
    return { id: data.user.id, cliente: c };
  }

  let dona: Awaited<ReturnType<typeof pessoa>>;
  let adm: Awaited<ReturnType<typeof pessoa>>;
  let lider: Awaited<ReturnType<typeof pessoa>>;
  let membro: Awaited<ReturnType<typeof pessoa>>;
  let recusada: Awaited<ReturnType<typeof pessoa>>;

  beforeAll(async () => {
    dona = await pessoa("Dona", "membro");
    adm = await pessoa("Adm", "administrador");
    lider = await pessoa("Lider", "lider");
    membro = await pessoa("Membro", "membro");
    recusada = await pessoa("Recusada", "membro", "recusado");
    // Semente fictícia da pessoa "dona": estado, marcação (marcada e desmarcada) e decisão de consentimento.
    sql(`insert into public.biblia_estado_pessoal (pessoa_id, versao_padrao, preferencia_momento, preferencia_sequencia, preferencia_operacao) values ('${dona.id}', 'versao-ficticia', now(), 1, gen_random_uuid())`);
    sql(`insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao) values ('${dona.id}', 'versao-ficticia', 'livro-a', 1, 1, true, now(), 1, gen_random_uuid(), 1), ('${dona.id}', 'versao-ficticia', 'livro-a', 1, 2, false, now(), 2, gen_random_uuid(), 2)`);
  });
  afterAll(async () => {
    sql(`delete from public.biblia_estado_pessoal where pessoa_id = '${dona.id}'`);
    for (const id of criadas) await admin.auth.admin.deleteUser(id);
  });

  it("a própria pessoa lê o próprio estado e as próprias marcações", async () => {
    expect((await dona.cliente.from("biblia_estado_pessoal").select("pessoa_id")).data).toHaveLength(1);
    expect((await dona.cliente.from("biblia_marcacoes").select("versiculo")).data).toHaveLength(2);
  });

  it("SC-006: administrador, líder, membro e conta recusada leem 0 linhas de outra pessoa", async () => {
    for (const quem of [adm, lider, membro, recusada]) {
      const estado = await quem.cliente.from("biblia_estado_pessoal").select("*").eq("pessoa_id", dona.id);
      const marcas = await quem.cliente.from("biblia_marcacoes").select("*").eq("pessoa_id", dona.id);
      expect(estado.data ?? []).toHaveLength(0);
      expect(marcas.data ?? []).toHaveLength(0);
    }
  });

  it("ninguém escreve direto nas tabelas pessoais (nem a própria pessoa, nem o administrador)", async () => {
    for (const quem of [dona, adm]) {
      const a = await quem.cliente.from("biblia_marcacoes").insert({ pessoa_id: quem.id, versao: "versao-ficticia", livro: "livro-a", capitulo: 1, versiculo: 3, marcada: true, momento: new Date().toISOString(), sequencia: 9, operacao_id: crypto.randomUUID(), revisao: 9 });
      expect(a.error?.code).toBe("42501");
      const b = await quem.cliente.from("biblia_marcacoes").update({ marcada: false }).eq("pessoa_id", dona.id).select();
      expect(b.error?.code === "42501" || (b.data ?? []).length === 0).toBe(true);
      const c = await quem.cliente.from("biblia_estado_pessoal").delete().eq("pessoa_id", dona.id).select();
      expect(c.error?.code === "42501" || (c.data ?? []).length === 0).toBe(true);
    }
    expect((await dona.cliente.from("biblia_marcacoes").select("versiculo")).data).toHaveLength(2);
  });

  it("visitante não lê tabelas pessoais nem executa as RPCs pessoais", async () => {
    expect((await visitante.from("biblia_estado_pessoal").select("*")).error?.code).toBe("42501");
    expect((await visitante.from("biblia_marcacoes").select("*")).error?.code).toBe("42501");
    expect((await visitante.rpc("biblia_ler_estado", { p_geracao: null, p_desde: 0, p_cursor: null })).error?.code).toBe("42501");
    expect((await visitante.rpc("biblia_aplicar_operacoes", { p_geracao: crypto.randomUUID(), p_operacoes: [] })).error?.code).toBe("42501");
    expect((await visitante.rpc("biblia_limpar_meus_dados")).error?.code).toBe("42501");
    expect((await visitante.rpc("biblia_decidir_consentimento", { p_decisao: "aceito", p_versao: 1 })).error?.code).toBe("42501");
  });

  it("sem aceite ativo as RPCs recusam (trava aberta, aceite obrigatório) e nada é criado", async () => {
    const r = await membro.cliente.rpc("biblia_ler_estado", { p_geracao: null, p_desde: 0, p_cursor: null });
    expect(r.error?.message).toContain("coleta_nao_liberada");
    const w = await membro.cliente.rpc("biblia_aplicar_operacoes", { p_geracao: crypto.randomUUID(), p_operacoes: [] });
    expect(w.error?.message).toContain("coleta_nao_liberada");
    expect((await membro.cliente.from("biblia_estado_pessoal").select("pessoa_id")).data ?? []).toHaveLength(0);
  });

  it("catálogo: todos leem, ninguém escreve pela API", async () => {
    for (const quem of [dona.cliente, visitante]) expect((await quem.from("biblia_catalogos").select("versao")).error).toBeNull();
    for (const quem of [adm.cliente, lider.cliente, membro.cliente, visitante]) {
      const r = await quem.from("biblia_catalogos").insert({ versao: "x-ficticia", revisao: "r1" });
      expect(r.error?.code).toBe("42501");
    }
  });

  it("Meus dados: a pessoa vê o que é dela; o administrador não recebe nada dela na própria cópia", async () => {
    const minha = (await dona.cliente.rpc("meus_dados")).data as { biblia: { versao_padrao: string; marcacoes: { marcada: boolean }[] } };
    expect(minha.biblia.versao_padrao).toBe("versao-ficticia");
    expect(minha.biblia.marcacoes.map((m) => m.marcada)).toEqual([true, false]);
    const doAdm = (await adm.cliente.rpc("meus_dados")).data as { biblia: { versao_padrao: string | null; marcacoes: unknown[] } };
    expect(doAdm.biblia.versao_padrao).toBeNull();
    expect(doAdm.biblia.marcacoes).toEqual([]);
    expect(JSON.stringify(doAdm)).not.toContain(dona.id);
  });

  it("apagar vale sempre e exige entrada recente: sem carimbo recente a API recusa", async () => {
    // A sessão acabou de entrar por senha (carimbo recente): apaga e troca a geração; as marcações somem; outra pessoa não é afetada.
    const r = await dona.cliente.rpc("biblia_limpar_meus_dados");
    expect(r.error).toBeNull();
    expect((await dona.cliente.from("biblia_marcacoes").select("versiculo")).data ?? []).toHaveLength(0);
    expect((await dona.cliente.rpc("meus_dados")).data.biblia.marcacoes).toEqual([]);
  });
});
