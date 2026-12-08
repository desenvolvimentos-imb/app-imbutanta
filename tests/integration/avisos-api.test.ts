// 015 / T046: avisos, preferências e aparelhos pela API pública (PostgREST) com sessões REAIS, contra o Supabase local. A regra completa está nos pgTAP 127 a 135;
// este teste prova que ela também vale por onde o navegador e qualquer pessoa com a chave pública chegam. Pessoas, ministério e avisos FICTÍCIOS, criados aqui.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const SENHA = "Senha1234";
const NEGADO = "42501";

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY"), servico: pega("SERVICE_ROLE_KEY") };
}

describe("avisos pela API pública", () => {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.servico, opcoes);
  const visitante = createClient(cfg.url, cfg.anon, opcoes);
  const tag = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const contas = {} as Record<"PARTICIPANTE" | "LIDER" | "ADMIN", { id: string; cliente: SupabaseClient }>;
  const ids: string[] = [];
  let ministerio = "";
  const avisos = {} as Record<"P1" | "P2" | "L1" | "A1" | "PMIN", string>;

  async function criarConta(nome: string, papel: "membro" | "administrador" = "membro") {
    const email = `avisosapi.${nome}.${tag}@teste.local`;
    const { data, error } = await admin.auth.admin.createUser({
      email, password: SENHA, email_confirm: true,
      user_metadata: { nome: `Pessoa ${nome} ${tag}`, sexo: "masculino", telefone: "+5511956730004", telefone_pais: "BR", maioridade: true },
    });
    if (error) throw error;
    ids.push(data.user.id);
    const up = await admin.from("perfis").update({ situacao: "aprovado", papel }).eq("id", data.user.id);
    if (up.error) throw up.error;
    const cliente = createClient(cfg.url, cfg.anon, opcoes);
    const entrada = await cliente.auth.signInWithPassword({ email, password: SENHA });
    if (entrada.error) throw entrada.error;
    return { id: data.user.id, cliente };
  }

  async function aviso(perfil: string, chave: string, extras: Record<string, unknown> = {}) {
    const r = await admin
      .from("avisos")
      .insert({ perfil_id: perfil, categoria: "informativos", tipo: "informativo_novo", dados: {}, link: "/informativos", chave: `api:${tag}:${chave}`, ...extras })
      .select("id")
      .single();
    if (r.error) throw r.error;
    return r.data.id as string;
  }

  beforeAll(async () => {
    contas.PARTICIPANTE = await criarConta("participante");
    contas.LIDER = await criarConta("lider");
    contas.ADMIN = await criarConta("admin", "administrador");
    const m = await admin.from("ministerios").insert({ nome: `Ministério avisos api ${tag}`, descricao: "" }).select("id").single();
    if (m.error) throw m.error;
    ministerio = m.data.id;
    const ins = async (q: PromiseLike<{ error: { message: string } | null }>) => { const r = await q; if (r.error) throw new Error(r.error.message); };
    await ins(admin.from("participacoes_ministerio").insert([
      { ministerio_id: ministerio, perfil_id: contas.PARTICIPANTE.id, papel: "participante" },
      { ministerio_id: ministerio, perfil_id: contas.LIDER.id, papel: "lider" },
    ]));
    avisos.P1 = await aviso(contas.PARTICIPANTE.id, "p1");
    avisos.P2 = await aviso(contas.PARTICIPANTE.id, "p2");
    avisos.L1 = await aviso(contas.LIDER.id, "l1");
    avisos.A1 = await aviso(contas.ADMIN.id, "a1");
    avisos.PMIN = await aviso(contas.PARTICIPANTE.id, "pmin", { categoria: "disponibilidade", tipo: "consulta_aberta", link: "/disponibilidade", ministerio_id: ministerio });
    await ins(admin.from("preferencias_aviso").insert([
      { perfil_id: contas.PARTICIPANTE.id, categoria: "estudos", canal: "app", ligado: false },
      { perfil_id: contas.LIDER.id, categoria: "informativos", canal: "app", ligado: false },
    ]));
    await ins(admin.from("configuracoes_aviso").insert([{ perfil_id: contas.PARTICIPANTE.id, lembrete_escala: "vespera" }, { perfil_id: contas.LIDER.id, lembrete_escala: "ambos" }]));
    await ins(admin.from("aparelhos_aviso").insert({ perfil_id: contas.PARTICIPANTE.id, nome: "iPhone, Safari", endpoint: `https://push.teste.local/api-${tag}`, chave_p256dh: "x", chave_auth: "y" }));
  });

  afterAll(async () => {
    for (const id of ids) await admin.auth.admin.deleteUser(id);
    await admin.from("ministerios").delete().eq("id", ministerio);
  });

  it("visitante (anon) não lê nem executa nada de avisos", async () => {
    for (const tabela of ["avisos", "preferencias_aviso", "configuracoes_aviso", "aparelhos_aviso", "entregas_aviso"]) {
      const r = await visitante.from(tabela).select("*");
      expect(r.error?.code, tabela).toBe(NEGADO);
    }
    const abrir = await visitante.rpc("abrir_aviso", { p_id: avisos.P1 });
    const todos = await visitante.rpc("marcar_todos_avisos_lidos");
    const ler = await visitante.rpc("ler_preferencias_avisos");
    expect([abrir.error?.code, todos.error?.code, ler.error?.code]).toEqual([NEGADO, NEGADO, NEGADO]);
  });

  it("cada pessoa lê só os PRÓPRIOS avisos (líder e administrador também)", async () => {
    // Outros testes publicam informativos gerais ao mesmo tempo e isso avisa TODAS as contas aprovadas: só interessam os avisos criados aqui.
    const ler = async (c: SupabaseClient) => ((await c.from("avisos").select("id").like("chave", `api:${tag}:%`)).data ?? []).map((a) => a.id as string).sort();
    expect(await ler(contas.PARTICIPANTE.cliente)).toEqual([avisos.P1, avisos.P2, avisos.PMIN].sort());
    expect(await ler(contas.LIDER.cliente)).toEqual([avisos.L1]);
    expect(await ler(contas.ADMIN.cliente)).toEqual([avisos.A1]);
  });

  it("preferências e configurações: só as próprias", async () => {
    const prefs = await contas.LIDER.cliente.from("preferencias_aviso").select("perfil_id, categoria");
    expect(prefs.data).toEqual([{ perfil_id: contas.LIDER.id, categoria: "informativos" }]);
    const conf = await contas.PARTICIPANTE.cliente.from("configuracoes_aviso").select("perfil_id, lembrete_escala");
    expect(conf.data).toEqual([{ perfil_id: contas.PARTICIPANTE.id, lembrete_escala: "vespera" }]);
    expect(((await contas.ADMIN.cliente.from("preferencias_aviso").select("*")).data ?? []).length).toBe(0);
  });

  it("aparelhos e entregas são tabelas fechadas: nem a própria pessoa lê", async () => {
    for (const c of [contas.PARTICIPANTE.cliente, contas.ADMIN.cliente]) {
      for (const tabela of ["aparelhos_aviso", "entregas_aviso"]) {
        const r = await c.from(tabela).select("*");
        expect(r.error?.code, tabela).toBe(NEGADO);
      }
    }
  });

  it("nenhuma escrita direta funciona em nenhuma tabela nova", async () => {
    const c = contas.PARTICIPANTE.cliente;
    const falhas = await Promise.all([
      c.from("avisos").insert({ perfil_id: contas.PARTICIPANTE.id, categoria: "estudos", tipo: "estudo_novo", dados: {}, link: "/estudos", chave: "x" }),
      c.from("avisos").update({ lido_em: new Date().toISOString() }).eq("id", avisos.P1),
      c.from("avisos").delete().eq("id", avisos.P1),
      c.from("preferencias_aviso").insert({ perfil_id: contas.PARTICIPANTE.id, categoria: "informativos", canal: "app", ligado: false }),
      c.from("preferencias_aviso").update({ ligado: true }).eq("perfil_id", contas.PARTICIPANTE.id),
      c.from("preferencias_aviso").delete().eq("perfil_id", contas.PARTICIPANTE.id),
      c.from("configuracoes_aviso").insert({ perfil_id: contas.ADMIN.id }),
      c.from("configuracoes_aviso").update({ lembrete_escala: "ambos" }).eq("perfil_id", contas.PARTICIPANTE.id),
      c.from("configuracoes_aviso").delete().eq("perfil_id", contas.PARTICIPANTE.id),
      c.from("aparelhos_aviso").insert({ perfil_id: contas.PARTICIPANTE.id, nome: "x", endpoint: "https://x.teste.local/1", chave_p256dh: "x", chave_auth: "y" }),
      c.from("aparelhos_aviso").update({ nome: "y" }).eq("perfil_id", contas.PARTICIPANTE.id),
      c.from("aparelhos_aviso").delete().eq("perfil_id", contas.PARTICIPANTE.id),
      c.from("entregas_aviso").insert({ aviso_id: avisos.P1, canal: "aparelho" }),
      c.from("entregas_aviso").delete().eq("aviso_id", avisos.P1),
    ]);
    for (const r of falhas) expect(r.error?.code).toBe(NEGADO);
    // E nada mudou.
    const intacto = await admin.from("avisos").select("lido_em").eq("id", avisos.P1).single();
    expect(intacto.data?.lido_em).toBeNull();
  });

  it("criar_aviso e as funções internas não são executáveis por visitante nem por pessoa logada", async () => {
    const pedido = { p_perfil: contas.PARTICIPANTE.id, p_tipo: "informativo_novo", p_dados: {}, p_link: "/informativos", p_chave: `api:${tag}:invasao` };
    for (const c of [visitante, contas.PARTICIPANTE.cliente, contas.ADMIN.cliente]) {
      const r = await c.rpc("criar_aviso", pedido);
      expect(r.error?.code).toBe(NEGADO);
      const e = await c.rpc("preferencia_efetiva", { p_perfil: contas.PARTICIPANTE.id, p_categoria: "estudos", p_canal: "app" });
      expect(e.error?.code).toBe(NEGADO);
    }
    const criado = await admin.from("avisos").select("id").eq("chave", `api:${tag}:invasao`);
    expect(criado.data).toEqual([]);
  });

  it("abrir aviso alheio devolve nulo, sem erro e sem marcar como lido", async () => {
    const r = await contas.LIDER.cliente.rpc("abrir_aviso", { p_id: avisos.P1 });
    expect(r.error).toBeNull();
    expect(r.data).toBeNull();
    const intacto = await admin.from("avisos").select("lido_em").eq("id", avisos.P1).single();
    expect(intacto.data?.lido_em).toBeNull();
  });

  it("marcar todos como lidos marca só os da própria pessoa", async () => {
    const r = await contas.ADMIN.cliente.rpc("marcar_todos_avisos_lidos");
    expect(r.error).toBeNull();
    expect(r.data).toBeGreaterThanOrEqual(1); // o aviso deste teste, mais os que outros testes tenham criado para todas as contas
    expect((await admin.from("avisos").select("lido_em").eq("id", avisos.A1).single()).data?.lido_em).not.toBeNull();
    const outros = await admin.from("avisos").select("id").in("id", [avisos.P1, avisos.P2, avisos.L1]).not("lido_em", "is", null);
    expect(outros.data).toEqual([]);
  });

  it("o aviso de um ministério some para quem saiu dele e volta se a pessoa voltar", async () => {
    const abrir = await contas.PARTICIPANTE.cliente.rpc("abrir_aviso", { p_id: avisos.PMIN });
    expect(abrir.data).toBe("/disponibilidade");
    await admin.from("participacoes_ministerio").delete().eq("ministerio_id", ministerio).eq("perfil_id", contas.PARTICIPANTE.id);
    const lista = await contas.PARTICIPANTE.cliente.from("avisos").select("id");
    expect((lista.data ?? []).map((a) => a.id)).not.toContain(avisos.PMIN);
    expect((await contas.PARTICIPANTE.cliente.rpc("abrir_aviso", { p_id: avisos.PMIN })).data).toBeNull();
    await admin.from("participacoes_ministerio").insert({ ministerio_id: ministerio, perfil_id: contas.PARTICIPANTE.id, papel: "participante" });
    const volta = await contas.PARTICIPANTE.cliente.from("avisos").select("id");
    expect((volta.data ?? []).map((a) => a.id)).toContain(avisos.PMIN);
  });

  it("Gestão só pode ser mudada por quem decide", async () => {
    const naoDecide = await contas.ADMIN.cliente.rpc("salvar_preferencia_aviso", { p_categoria: "gestao", p_canal: "app", p_ligado: false });
    expect(naoDecide.error).toBeNull(); // administrador decide
    const participante = await contas.PARTICIPANTE.cliente.rpc("salvar_preferencia_aviso", { p_categoria: "gestao", p_canal: "app", p_ligado: false });
    expect(participante.error?.message).toBe("categoria_invalida");
    const lider = await contas.LIDER.cliente.rpc("salvar_preferencia_aviso", { p_categoria: "gestao", p_canal: "app", p_ligado: false });
    expect(lider.error).toBeNull();
  });
});
