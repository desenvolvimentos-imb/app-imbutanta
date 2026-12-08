// 014 / T026: "Meus dados" pela API pública (PostgREST) com sessões REAIS, contra o Supabase local. As regras completas estão nos pgTAP 123 a 126;
// este teste prova que elas também valem por onde o navegador e qualquer pessoa com a chave pública chegam, com tokens de verdade (inclusive o carimbo
// de entrada). Todas as contas são FICTÍCIAS e criadas aqui, para não gastar o limite por hora das contas do seed.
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

/** Roda SQL como dono do banco no contêiner local (só para preparar o cenário de "entrada antiga"). */
function sql(comando: string) {
  const nome = execSync("docker ps --format '{{.Names}}' | grep supabase_db | head -1", { encoding: "utf8" }).trim();
  execSync(`docker exec ${nome} psql -U postgres -c "${comando}"`, { stdio: "ignore" });
}

describe("meus dados pela API pública", () => {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.servico, opcoes);
  const visitante = createClient(cfg.url, cfg.anon, opcoes);
  const criadas: string[] = [];
  const tag = `${Date.now()}${Math.floor(Math.random() * 100)}`;

  async function pessoa(nome: string, situacao: "aprovado" | "recusado" | "acesso_removido" = "aprovado") {
    const email = `md.${nome.toLowerCase()}.${tag}@teste.local`;
    const { data, error } = await admin.auth.admin.createUser({
      email, password: SENHA, email_confirm: true,
      user_metadata: { nome: `Pessoa ${nome} ${tag}`, sexo: "feminino", telefone: "+5511956730001", telefone_pais: "BR", maioridade: true },
    });
    if (error) throw error;
    criadas.push(data.user.id);
    await admin.from("perfis").update({ situacao }).eq("id", data.user.id);
    const c = createClient(cfg.url, cfg.anon, opcoes);
    const r = await c.auth.signInWithPassword({ email, password: SENHA });
    if (r.error) throw r.error;
    return { id: data.user.id, email, cliente: c };
  }

  let a: Awaited<ReturnType<typeof pessoa>>, b: Awaited<ReturnType<typeof pessoa>>;
  beforeAll(async () => {
    a = await pessoa("A");
    b = await pessoa("B");
  });
  afterAll(async () => {
    for (const id of criadas) await admin.auth.admin.deleteUser(id);
  });

  it("visitante sem login não executa nenhuma das funções nem lê a tabela de downloads", async () => {
    expect((await visitante.rpc("meus_dados")).error?.code).toBe("42501");
    expect((await visitante.rpc("registrar_download_meus_dados", { p_formato: "leitura" })).error?.code).toBe("42501");
    expect((await visitante.from("downloads_meus_dados").select("*")).error?.code).toBe("42501");
    expect((await visitante.rpc("locais_de_dados_pessoais")).error?.code).toBe("42501");
  });

  it("quem tem login também não lê a tabela de downloads nem o catálogo", async () => {
    expect((await a.cliente.from("downloads_meus_dados").select("*")).error?.code).toBe("42501");
    expect((await a.cliente.rpc("locais_de_dados_pessoais")).error?.code).toBe("42501");
    const escrita = await a.cliente.from("downloads_meus_dados").insert({ perfil_id: a.id, formato: "leitura" });
    expect(escrita.error?.code).toBe("42501");
  });

  it("cada pessoa recebe só os próprios dados, e a função não aceita indicar outra pessoa", async () => {
    const ra = await a.cliente.rpc("meus_dados");
    const rb = await b.cliente.rpc("meus_dados");
    expect(ra.error).toBeNull();
    expect(ra.data.conta.email).toBe(a.email);
    expect(rb.data.conta.email).toBe(b.email);
    expect(JSON.stringify(ra.data)).not.toContain(b.email);
    const indicando = await a.cliente.rpc("meus_dados", { p_pessoa: b.id });
    expect(indicando.error).not.toBeNull();
    expect(indicando.data).toBeNull();
  });

  it("conta recusada e conta sem acesso recebem os próprios dados", async () => {
    for (const situacao of ["recusado", "acesso_removido"] as const) {
      const p = await pessoa(`S${situacao.slice(0, 3)}`, situacao);
      const r = await p.cliente.rpc("meus_dados");
      expect(r.error).toBeNull();
      expect(r.data.conta.situacao).toBe(situacao);
    }
  });

  it("login recente registra o download; o histórico mostra a data na conta", async () => {
    const r = await a.cliente.rpc("registrar_download_meus_dados", { p_formato: "estruturado" });
    expect(r.error).toBeNull();
    expect(r.data.liberado).toBe(true);
    const de = await a.cliente.rpc("meus_dados");
    expect(de.data.conta.ultimo_download_em).not.toBeNull();
    const outra = await b.cliente.rpc("meus_dados");
    expect(outra.data.conta.ultimo_download_em).toBeNull();
  });

  it("com o token renovado mas a ENTRADA antiga (11 minutos), o banco recusa com entrada_antiga e não grava", async () => {
    const p = await pessoa("Antiga");
    // O carimbo do token vem da tabela de métodos de entrada da sessão; recua-o e renova o token para ele refletir isso.
    sql(`update auth.mfa_amr_claims set updated_at = now() - interval '11 minutes', created_at = now() - interval '11 minutes' where session_id in (select id from auth.sessions where user_id = '${p.id}')`);
    const renovada = await p.cliente.auth.refreshSession();
    expect(renovada.error).toBeNull();
    const claims = await p.cliente.auth.getClaims();
    const carimbo = (claims.data?.claims.amr as { timestamp: number }[])[0].timestamp;
    expect(Date.now() / 1000 - carimbo).toBeGreaterThan(600);

    const r = await p.cliente.rpc("registrar_download_meus_dados", { p_formato: "leitura" });
    expect(r.error?.message).toBe("entrada_antiga");
    const lista = await admin.from("downloads_meus_dados").select("id").eq("perfil_id", p.id);
    expect(lista.data).toEqual([]);
    // Ver a tela continua valendo: só o ARQUIVO exige entrada recente.
    expect((await p.cliente.rpc("meus_dados")).error).toBeNull();
  });

  it("o limite é 5 por hora, e chamadas SIMULTÂNEAS na borda gravam só uma (várias rodadas, muitas chamadas)", async () => {
    // Sem a trava por pessoa a corrida é rara com poucas chamadas; por isso 5 pessoas × 30 chamadas ao mesmo tempo (a sabotagem S6 do contrato
    // banco-rpc.md precisa fazer ao menos uma rodada falhar).
    for (let rodada = 0; rodada < 5; rodada++) {
      const p = await pessoa(`Limite${rodada}`);
      const agora = Date.now();
      await admin.from("downloads_meus_dados").insert(
        [10, 20, 30, 40].map((min) => ({ perfil_id: p.id, formato: "leitura", baixado_em: new Date(agora - min * 60_000).toISOString() })),
      );
      const respostas = await Promise.all(
        Array.from({ length: 30 }, () => p.cliente.rpc("registrar_download_meus_dados", { p_formato: "leitura" })),
      );
      const liberadas = respostas.filter((r) => r.data?.liberado === true).length;
      expect(liberadas, `rodada ${rodada}`).toBe(1);
      const recusadas = respostas.filter((r) => r.data?.liberado === false);
      expect(recusadas).toHaveLength(29);
      expect(recusadas[0].data.limite).toBe(5);
      const total = await admin.from("downloads_meus_dados").select("id").eq("perfil_id", p.id);
      expect(total.data, `rodada ${rodada}`).toHaveLength(5);
    }
  });

  it("excluir a conta apaga as datas de download", async () => {
    const p = await pessoa("Exclui");
    await p.cliente.rpc("registrar_download_meus_dados", { p_formato: "leitura" });
    expect((await admin.from("downloads_meus_dados").select("id").eq("perfil_id", p.id)).data).toHaveLength(1);
    await admin.auth.admin.deleteUser(p.id);
    expect((await admin.from("downloads_meus_dados").select("id").eq("perfil_id", p.id)).data).toEqual([]);
  });
});

