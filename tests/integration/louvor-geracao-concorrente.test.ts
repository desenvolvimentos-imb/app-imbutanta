// T043: duas pessoas (o líder e um administrador) geram o MESMO mês NO MESMO INSTANTE. O ministério é
// travado (`for update`) e a versão do retrato é conferida, então só há uma ordem possível: uma geração
// vale e a outra recebe `geracao_dados_desatualizados`. Nunca há escalas duplicadas na mesma data
// (research.md, decisão 5). O pgTAP roda numa conexão só; aqui são duas sessões reais, várias vezes.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

const SENHA = "Senha1234";
const RODADAS = 15;
const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY"), servico: pega("SERVICE_ROLE_KEY") };
}

async function criarConta(admin: SupabaseClient, nome: string, email: string, papel?: string) {
  const { data, error } = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { nome } });
  if (error) throw error;
  await admin.from("perfis").update({ situacao: "aprovado", ...(papel ? { papel } : {}) }).eq("id", data.user.id);
  return data.user.id as string;
}

async function entrar(url: string, anon: string, email: string) {
  const cliente = createClient(url, anon, opcoes);
  const { error } = await cliente.auth.signInWithPassword({ email, password: SENHA });
  if (error) throw error;
  return cliente;
}

/** Hoje + N dias em São Paulo, "AAAA-MM-DD". */
function dia(dias: number) {
  const d = new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
}

describe("concorrência: duas gerações do mesmo mês", () => {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.servico, opcoes);
  const sufixo = `${Date.now()}`;
  let ministerio: string;
  let funcao: string;
  let pessoa: string;
  let clienteLider: SupabaseClient;
  let clienteAdmin: SupabaseClient;

  beforeAll(async () => {
    const emailLider = `conc-lou-l-${sufixo}@teste.local`;
    const emailAdmin = `conc-lou-a-${sufixo}@teste.local`;
    const lider = await criarConta(admin, `Lider Louvor ${sufixo}`, emailLider);
    await criarConta(admin, `Admin Louvor ${sufixo}`, emailAdmin, "administrador");
    pessoa = await criarConta(admin, `Pessoa Louvor ${sufixo}`, `conc-lou-p-${sufixo}@teste.local`);
    const { data: m } = await admin.from("ministerios").insert({ nome: `Teste Concorrência Geração ${sufixo}`, descricao: "" }).select("id").single();
    ministerio = m!.id;
    await admin.rpc("semear_regras_louvor", { p_ministerio: ministerio });
    await admin.from("participacoes_ministerio").insert([
      { ministerio_id: ministerio, perfil_id: lider, papel: "lider" },
      { ministerio_id: ministerio, perfil_id: pessoa, papel: "participante" },
    ]);
    const { data: f } = await admin.from("funcoes_ministerio").insert({ ministerio_id: ministerio, nome: "Vocal" }).select("id").single();
    funcao = f!.id;
    clienteLider = await entrar(cfg.url, cfg.anon, emailLider);
    clienteAdmin = await entrar(cfg.url, cfg.anon, emailAdmin);
  });

  it(`em ${RODADAS} rodadas, uma geração vale e a outra é recusada; nunca duas escalas na mesma data`, async () => {
    const resultados = { lider_primeiro: 0, admin_primeiro: 0 };

    for (let i = 0; i < RODADAS; i++) {
      const data = dia(40 + i * 40); // cada rodada num mês diferente, para o retrato ser sempre "limpo"
      const { data: consulta } = await admin.from("consultas_disponibilidade")
        .insert({ ministerio_id: ministerio, titulo: `Rodada ${i}` }).select("id").single();
      await admin.from("datas_consulta").insert({ consulta_id: consulta!.id, ministerio_id: ministerio, data });

      const { data: retrato } = await clienteLider.rpc("ler_dados_louvor", { p_ministerio: ministerio, p_mes: data });
      const { versao, versao_regras: versaoRegras } = retrato as { versao: string; versao_regras: { id: string } };
      const resultado = (rotulo: string) => ({
        mes: data.slice(0, 7) + "-01", evento: "Culto", horario: "19:00", ministros: [],
        escalas: [{ data, vagas: [{ funcao_id: funcao, rotulo, perfil_id: pessoa }] }],
        limitacoes: [], resumo: {},
      });
      const gerar = (cliente: SupabaseClient, rotulo: string) => cliente.rpc("salvar_geracao", {
        p_ministerio: ministerio, p_consulta: consulta!.id, p_resultado: resultado(rotulo), p_versao: versao, p_versao_regras: versaoRegras.id, p_substituir: true,
      });

      const [a, b] = await Promise.all([gerar(clienteLider, "Do líder"), gerar(clienteAdmin, "Do administrador")]);
      const sucessos = [a, b].filter((r) => r.error === null);
      const recusadas = [a, b].filter((r) => r.error !== null);
      expect(sucessos, "exatamente uma geração vale").toHaveLength(1);
      expect(recusadas[0].error!.message).toBe("geracao_dados_desatualizados");

      const { data: escalas } = await admin.from("escalas").select("id, vagas_escala(rotulo)").eq("ministerio_id", ministerio).eq("data", data);
      expect(escalas, "nunca duas escalas na mesma data").toHaveLength(1);
      const venceu = (escalas![0].vagas_escala as { rotulo: string }[])[0].rotulo;
      if (venceu === "Do líder") resultados.lider_primeiro++;
      else resultados.admin_primeiro++;
    }
    console.info("[concorrência geração]", resultados);
  });
});
