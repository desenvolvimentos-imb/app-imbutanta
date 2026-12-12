// 015 / T071 e T074: envio ao aparelho contra o Supabase LOCAL, com pessoas e aparelhos FICTÍCIOS e um enviador falso (nenhuma rede, nenhuma chave). Prova: as funções de
// reserva só valem para o servidor de envio; a rota exige o segredo; cada notificação vai uma vez a cada aparelho (inclusive com duas chamadas ao mesmo tempo); 404/410 removem o
// aparelho; falha de um aparelho não impede os outros nem a notificação no app; nada que identifique aparelho ou conteúdo vai para o registro nem para o texto enviado.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Enviador } from "@/lib/notificacoes/enviar";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const SEGREDO = "segredo-de-teste-sem-valor-real";
const NEGADO = "42501";

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY"), servico: pega("SERVICE_ROLE_KEY") };
}

describe("envio de notificações ao aparelho", () => {
  const cfg = configLocal();
  const admin: SupabaseClient = createClient(cfg.url, cfg.servico, opcoes);
  const tag = `${Date.now()}${Math.floor(Math.random() * 100)}`;
  const ids: string[] = [];
  let pessoa = "";
  let outra = "";
  const aparelhos: Record<string, string> = {};

  async function criarConta(nome: string) {
    const { data, error } = await admin.auth.admin.createUser({
      email: `avisosenvio.${nome}.${tag}@teste.local`, password: "Senha1234", email_confirm: true,
      user_metadata: { nome: `Pessoa ${nome} ${tag}`, sexo: "feminino", telefone: "+5511956730005", telefone_pais: "BR", maioridade: true },
    });
    if (error) throw error;
    ids.push(data.user.id);
    const up = await admin.from("perfis").update({ situacao: "aprovado" }).eq("id", data.user.id);
    if (up.error) throw up.error;
    return data.user.id as string;
  }

  async function aparelho(perfil: string, nome: string, sufixo: string) {
    const endpoint = `https://push.teste.local/envio-${tag}-${sufixo}`;
    const r = await admin.from("aparelhos_notificacao").insert({ perfil_id: perfil, nome, endpoint, chave_p256dh: `P-${sufixo}`, chave_auth: `A-${sufixo}`, ativado_em: new Date(Date.now() - 3_600_000).toISOString() }).select("id").single();
    if (r.error) throw r.error;
    aparelhos[sufixo] = r.data.id;
    return endpoint;
  }

  /** Cria uma notificação pelo caminho oficial e libera a entrega (se o teste rodar entre 22h e 7h, o silêncio não atrapalha). */
  async function avisar(perfil: string, chave: string, tipo = "escala_incluida", dados: Record<string, string> = { evento: "Culto de teste", ministerio: `Ministério de teste ${tag}` }) {
    const r = await admin.rpc("criar_notificacao", { p_perfil: perfil, p_tipo: tipo, p_dados: dados, p_link: "/minhas-escalas", p_chave: `envio:${tag}:${chave}` });
    if (r.error) throw r.error;
    const notificacao = r.data as string;
    await admin.from("entregas_notificacao").update({ enviar_apos: new Date(Date.now() - 60_000).toISOString() }).eq("notificacao_id", notificacao);
    return notificacao;
  }

  beforeAll(async () => {
    pessoa = await criarConta("a");
    outra = await criarConta("b");
    await aparelho(pessoa, "Aparelho A1", "a1");
    await aparelho(pessoa, "Aparelho A2", "a2");
  });

  afterAll(async () => {
    for (const id of ids) await admin.auth.admin.deleteUser(id);
  });

  it("reserva e remoção de aparelhos não são executáveis por visitante nem por pessoa logada", async () => {
    const entrada = createClient(cfg.url, cfg.anon, opcoes);
    const email = `avisosenvio.a.${tag}@teste.local`;
    const logada = createClient(cfg.url, cfg.anon, opcoes);
    expect((await logada.auth.signInWithPassword({ email, password: "Senha1234" })).error).toBeNull();
    for (const c of [entrada, logada]) {
      expect((await c.rpc("reservar_entregas_notificacao", { p_limite: 10 })).error?.code).toBe(NEGADO);
      expect((await c.rpc("remover_aparelhos_inalcancaveis", { p_ids: [aparelhos.a1] })).error?.code).toBe(NEGADO);
    }
    expect((await admin.from("aparelhos_notificacao").select("id").eq("id", aparelhos.a1)).data).toHaveLength(1);
  });

  describe("rota POST /api/notificacoes/enviar", () => {
    beforeAll(() => {
      vi.stubEnv("SEGREDO_ENVIO_NOTIFICACOES", SEGREDO);
      vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", cfg.servico);
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", cfg.url);
      vi.stubEnv("NOTIFICACOES_ENVIADOR_DE_TESTE", "1");
    });
    afterAll(() => vi.unstubAllEnvs());

    it("sem cabeçalho ou com segredo errado: 401, sem corpo e sem tocar no banco", async () => {
      const { POST } = await import("@/app/api/notificacoes/enviar/route");
      const notificacao = await avisar(pessoa, "rota-401");
      for (const cabecalhos of [{} as Record<string, string>, { authorization: "Bearer errado" }, { authorization: SEGREDO }, { authorization: `Basic ${SEGREDO}` }]) {
        const r = await POST(new Request("http://localhost/api/notificacoes/enviar", { method: "POST", headers: cabecalhos }));
        expect(r.status).toBe(401);
        expect(await r.text()).toBe("");
      }
      const entrega = await admin.from("entregas_notificacao").select("enviada_em").eq("notificacao_id", notificacao).single();
      expect(entrega.data?.enviada_em).toBeNull();
    });

    it("só POST é aceito (os demais métodos recebem 405 do Next)", async () => {
      const modulo = (await import("@/app/api/notificacoes/enviar/route")) as Record<string, unknown>;
      expect(Object.keys(modulo).filter((k) => /^(GET|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(k))).toEqual([]);
      expect(typeof modulo.POST).toBe("function");
    });

    it("com o segredo certo: envia a cada aparelho ativo, remove os que sumiram e mantém a notificação no app", async () => {
      const { POST } = await import("@/app/api/notificacoes/enviar/route");
      const sumiu = await aparelho(pessoa, "Aparelho que sumiu", "sumiu").then((e) => e.replace(`${tag}-sumiu`, `${tag}-sumiu`));
      // O enviador falso responde 410 a endereços terminados em "-sumiu".
      expect(sumiu.endsWith("-sumiu")).toBe(true);
      const notificacao = await avisar(pessoa, "rota-ok");
      const r = await POST(new Request("http://localhost/api/notificacoes/enviar", { method: "POST", headers: { authorization: `Bearer ${SEGREDO}` } }));
      expect(r.status).toBe(200);
      const corpo = (await r.json()) as { enviados: number; removidos: number };
      expect(corpo.enviados).toBeGreaterThanOrEqual(2);
      expect(corpo.removidos).toBeGreaterThanOrEqual(1);
      expect((await admin.from("aparelhos_notificacao").select("id").eq("id", aparelhos.sumiu)).data).toEqual([]);
      expect((await admin.from("aparelhos_notificacao").select("id").eq("id", aparelhos.a1)).data).toHaveLength(1);
      expect((await admin.from("notificacoes").select("id").eq("id", notificacao)).data).toHaveLength(1);
      expect((await admin.from("entregas_notificacao").select("enviada_em").eq("notificacao_id", notificacao).single()).data?.enviada_em).not.toBeNull();
      // Nenhum detalhe técnico na resposta.
      expect(JSON.stringify(corpo)).not.toMatch(/push\.teste\.local|P-a1|A-a1/);
    });
  });

  describe("rodada de envio", () => {
    it("cada notificação vai uma vez a cada aparelho, mesmo com duas chamadas ao mesmo tempo", async () => {
      const { executarEnvio } = await import("@/lib/notificacoes/rodada-de-envio");
      const notificacoes: string[] = [];
      for (let i = 0; i < 6; i += 1) notificacoes.push(await avisar(pessoa, `simultaneo-${i}`));
      const envios: string[] = [];
      const enviador: Enviador = async (a, carga) => {
        if (a.endpoint.includes(`envio-${tag}-`)) envios.push(`${a.endpoint}|${(JSON.parse(carga) as { etiqueta: string }).etiqueta}`);
        return { status: 201 };
      };
      await Promise.all([executarEnvio(admin, enviador), executarEnvio(admin, enviador)]);
      for (const notificacao of notificacoes) {
        for (const sufixo of ["a1", "a2"]) {
          const chave = `https://push.teste.local/envio-${tag}-${sufixo}|${notificacao}`;
          expect(envios.filter((e) => e === chave), chave).toHaveLength(1);
        }
      }
    });

    it("falha de um aparelho não impede os outros nem a notificação no app, e o registro não tem endereço, chave nem texto", async () => {
      const { executarEnvio } = await import("@/lib/notificacoes/rodada-de-envio");
      const notificacao = await avisar(pessoa, "falha-parcial");
      const recebidos: string[] = [];
      const enviador: Enviador = async (a) => {
        if (a.endpoint.endsWith("-a1")) throw Object.assign(new Error(`falhou ${a.endpoint} ${a.chave_auth}`), { statusCode: 500 });
        if (a.endpoint.includes(`envio-${tag}-`)) recebidos.push(a.endpoint);
        return { status: 201 };
      };
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const resumo = await executarEnvio(admin, enviador);
      const registro = log.mock.calls.map((c) => c.join(" ")).join("\n");
      log.mockRestore();
      expect(recebidos).toContain(`https://push.teste.local/envio-${tag}-a2`);
      expect(resumo.enviados).toBeGreaterThanOrEqual(1);
      expect(registro).toContain("500");
      expect(registro).not.toMatch(/push\.teste\.local|A-a1|P-a1|Culto de teste|Ministério de teste/);
      expect((await admin.from("notificacoes").select("id").eq("id", notificacao)).data).toHaveLength(1);
      expect((await admin.from("aparelhos_notificacao").select("id").eq("id", aparelhos.a1)).data).toHaveLength(1);
    });

    it("o texto enviado é genérico: nunca traz título, nome de pessoa nem de ministério", async () => {
      const { executarEnvio } = await import("@/lib/notificacoes/rodada-de-envio");
      const notificacao = await avisar(pessoa, "texto", "troca_pedida", { evento: "Culto do Retiro de março", ministerio: `Ministério de teste ${tag}`, titulo: "Retiro de março" });
      const cargas: string[] = [];
      const enviador: Enviador = async (a, carga) => {
        if (a.endpoint.includes(`envio-${tag}-`) && carga.includes(notificacao)) cargas.push(carga);
        return { status: 201 };
      };
      await executarEnvio(admin, enviador);
      expect(cargas.length).toBeGreaterThanOrEqual(1);
      for (const c of cargas) {
        expect(JSON.parse(c)).toEqual({ titulo: "IM Butantã", corpo: "Você recebeu um pedido de troca", url: `/notificacoes/${notificacao}`, etiqueta: notificacao });
        expect(c).not.toMatch(/Retiro|Culto|Ministério|Pessoa/);
      }
    });

    it("aparelho de outra pessoa nunca recebe a notificação de quem não é dela", async () => {
      const { executarEnvio } = await import("@/lib/notificacoes/rodada-de-envio");
      await aparelho(outra, "Aparelho B1", "b1");
      const notificacao = await avisar(pessoa, "so-dela");
      const destinos: string[] = [];
      const enviador: Enviador = async (a, carga) => {
        if (carga.includes(notificacao)) destinos.push(a.endpoint);
        return { status: 201 };
      };
      await executarEnvio(admin, enviador);
      expect(destinos.some((d) => d.endsWith("-b1"))).toBe(false);
    });
  });
});
