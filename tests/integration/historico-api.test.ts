// 029: o histórico de atividades pela API de verdade (cliente com o papel de cada pessoa, nunca como dono do banco):
//   * ninguém altera nem apaga registros, nem o service_role;
//   * só administrador e líder consultam; o líder só vê o ministério que lidera; fora do alcance = mesma resposta de "não existe";
//   * valores sensíveis nunca entram (varredura com valores armadilha), e se o registro falhar a ação não acontece.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const SENHA = "Senha1234";
const TELEFONE_ARMADILHA = "+5511987654321";

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY"), servico: pega("SERVICE_ROLE_KEY") };
}

describe("histórico de atividades pela API", () => {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.servico, opcoes);
  const tag = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const ids: string[] = [];
  let min1 = "";
  let min2 = "";
  let cAdm: SupabaseClient;
  let cLider: SupabaseClient;
  let cComum: SupabaseClient;
  let idComum = "";

  async function conta(nome: string, papel: "membro" | "administrador" = "membro") {
    const email = `hist.${nome}.${tag}@teste.local`;
    const { data, error } = await admin.auth.admin.createUser({
      email, password: SENHA, email_confirm: true,
      user_metadata: { nome: `Pessoa ${nome} ${tag}`, sexo: "masculino", telefone: TELEFONE_ARMADILHA, telefone_pais: "BR", maioridade: true },
    });
    if (error) throw error;
    ids.push(data.user.id);
    await admin.from("perfis").update({ situacao: "aprovado", papel }).eq("id", data.user.id);
    const c = createClient(cfg.url, cfg.anon, opcoes);
    expect((await c.auth.signInWithPassword({ email, password: SENHA })).error).toBeNull();
    return { id: data.user.id, c };
  }

  beforeAll(async () => {
    const a = await conta("adm", "administrador");
    const l = await conta("lid");
    const p = await conta("com");
    cAdm = a.c; cLider = l.c; cComum = p.c; idComum = p.id;
    const m = async (n: string) => {
      const r = await admin.from("ministerios").insert({ nome: `${n} ${tag}`, descricao: "" }).select("id").single();
      expect(r.error).toBeNull();
      return r.data!.id as string;
    };
    min1 = await m("Hist A");
    min2 = await m("Hist B");
    await admin.from("participacoes_ministerio").insert({ ministerio_id: min1, perfil_id: l.id, papel: "lider" });
    // atividades feitas por pessoas (com o JWT delas): o administrador cria uma função em cada ministério
    for (const mi of [min1, min2]) {
      const r = await cAdm.rpc("criar_funcao", { p_ministerio: mi, p_nome: `Funcao ${tag}` });
      expect(r.error).toBeNull();
    }
    // dado sensível alterado pela própria pessoa: só "alterou" pode aparecer
    await admin.from("dados_pessoais").update({ telefone_e164: "+5511911112222" }).eq("perfil_id", p.id);
  });

  afterAll(async () => {
    for (const id of ids) await admin.auth.admin.deleteUser(id);
    await admin.from("ministerios").delete().in("id", [min1, min2]);
  });

  it("ninguém altera nem apaga registros, nem o service_role", async () => {
    const lido = await cAdm.rpc("historico_listar", { p_filtros: {}, p_limite: 5 });
    expect(lido.error).toBeNull();
    for (const c of [cAdm, cLider, cComum, admin]) {
      const u = await c.from("historico_atividades").update({ acao: "excluiu" }).neq("id", 0);
      const d = await c.from("historico_atividades").delete().neq("id", 0);
      const s = await c.from("historico_atividades").select("id").limit(1);
      expect(u.error, "update").not.toBeNull();
      expect(d.error, "delete").not.toBeNull();
      expect(s.error, "leitura direta").not.toBeNull();
    }
  });

  it("participante comum não consulta nada; a resposta é a mesma de um recurso que não existe", async () => {
    for (const [fn, args] of [["historico_listar", { p_filtros: {} }], ["historico_opcoes", {}], ["historico_inicio", {}], ["historico_detalhe", { p_id: 1 }], ["historico_exportar", { p_filtros: {} }]] as const) {
      const r = await cComum.rpc(fn, args);
      expect(r.error?.message, fn).toContain("sem_permissao");
    }
  });

  it("o líder vê só o ministério que lidera e não exporta", async () => {
    const r = await cLider.rpc("historico_listar", { p_filtros: {}, p_limite: 100 });
    expect(r.error).toBeNull();
    const linhas = r.data as { ministerio_id: string | null }[];
    expect(linhas.length).toBeGreaterThan(0);
    for (const l of linhas) expect(l.ministerio_id).toBe(min1);
    expect((await cLider.rpc("historico_exportar", { p_filtros: {} })).error?.message).toContain("sem_permissao");
    // filtrar por outro ministério não amplia o alcance
    const outro = await cLider.rpc("historico_listar", { p_filtros: { ministerio: min2 }, p_limite: 100 });
    expect((outro.data as unknown[] | null) ?? []).toHaveLength(0);
  });

  it("o administrador vê os dois ministérios, o autor com nome e o papel da hora; a exportação grava o próprio download", async () => {
    const r = await cAdm.rpc("historico_listar", { p_filtros: { texto: `Funcao ${tag}` }, p_limite: 100 });
    expect(r.error).toBeNull();
    const linhas = r.data as { ministerio_id: string; autor_nome: string; autor_papel: string; acao: string }[];
    expect(new Set(linhas.map((l) => l.ministerio_id))).toEqual(new Set([min1, min2]));
    expect(linhas.every((l) => l.autor_nome.includes(tag) && l.autor_papel === "administrador" && l.acao === "criou")).toBe(true);
    const antes = await cAdm.rpc("historico_listar", { p_filtros: { acao: "baixou" }, p_limite: 100 });
    const exp = await cAdm.rpc("historico_exportar", { p_filtros: { texto: `Funcao ${tag}` } });
    expect(exp.error).toBeNull();
    const depois = await cAdm.rpc("historico_listar", { p_filtros: { acao: "baixou" }, p_limite: 100 });
    expect((depois.data as unknown[]).length).toBe((antes.data as unknown[]).length + 1);
  });

  it("filtro inválido é recusado", async () => {
    expect((await cAdm.rpc("historico_listar", { p_filtros: { inventado: "x" } })).error?.message).toContain("filtro_invalido");
  });

  it("privacidade: o telefone nunca aparece no histórico (nem antes nem depois), só 'alterou'", async () => {
    const lista = await cAdm.rpc("historico_listar", { p_filtros: { area: "perfil", acao: "alterou", texto: "" }, p_limite: 100 });
    expect(lista.error).toBeNull();
    const alvo = (lista.data as { id: number; item_id: string }[]).find((l) => l.item_id === idComum);
    expect(alvo, "registro da alteração do telefone").toBeDefined();
    const det = await cAdm.rpc("historico_detalhe", { p_id: alvo!.id });
    expect(det.error).toBeNull();
    const texto = JSON.stringify([lista.data, det.data]);
    expect(texto).not.toContain("5511987654321");
    expect(texto).not.toContain("5511911112222");
    expect(texto).toContain("telefone_e164");
    expect(texto).toContain('"oculto":true');
  });

  it("a entrada no app é registrada só com a categoria do aparelho; valor estranho é recusado", async () => {
    expect((await cComum.rpc("historico_registrar_entrada", { p_aparelho: "celular" })).error).toBeNull();
    expect((await cComum.rpc("historico_registrar_entrada", { p_aparelho: "Mozilla/5.0 (X11; Linux)" })).error?.message).toContain("filtro_invalido");
    const r = await cAdm.rpc("historico_listar", { p_filtros: { autor: idComum, acao: "entrou" }, p_limite: 10 });
    expect((r.data as { aparelho: string }[])[0].aparelho).toBe("celular");
  });

  it("'Meus dados' traz as atividades da própria pessoa, sem valores", async () => {
    const r = await cComum.rpc("meus_dados");
    expect(r.error).toBeNull();
    const a = (r.data as { atividades: { total: number; registros: { campos: string[] }[] } }).atividades;
    expect(a.total).toBeGreaterThan(0);
    expect(JSON.stringify(a)).not.toContain("5511911112222");
  });

  it("concorrência: várias ações ao mesmo tempo geram um registro cada, sem perda nem duplicata", async () => {
    const nomes = Array.from({ length: 12 }, (_, i) => `Conc ${i} ${tag}`);
    const r = await Promise.all(nomes.map((n) => cAdm.rpc("criar_funcao", { p_ministerio: min1, p_nome: n })));
    for (const x of r) expect(x.error).toBeNull();
    const lista = await cAdm.rpc("historico_listar", { p_filtros: { texto: `Conc `, ministerio: min1, acao: "criou" }, p_limite: 100 });
    const achadas = (lista.data as { nome_item: string }[]).map((l) => l.nome_item).filter((n) => n.endsWith(tag));
    expect(achadas.sort()).toEqual([...nomes].sort());
  });
});
