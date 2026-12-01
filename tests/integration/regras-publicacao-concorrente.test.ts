// T062 (006): duas pessoas (o líder e um administrador) mexendo nas regras NO MESMO INSTANTE, em duas sessões
// reais. O ministério é travado (`for update`), então só há uma ordem possível:
//  - duas publicações da mesma edição: uma vale, a outra recebe `edicao_inexistente`; a numeração não pula
//    nem repete (CS-006);
//  - uma publicação junto de uma geração feita com a versão ANTIGA: a geração vale (se veio antes) ou é
//    recusada com `regras_desatualizadas` (se veio depois); nunca grava a versão errada (RF-026).
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

const SENHA = "Senha1234";
const RODADAS = 8;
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

describe("concorrência: publicação das regras", () => {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.servico, opcoes);
  const sufixo = `${Date.now()}`;
  let ministerio: string;
  let funcao: string;
  let pessoa: string;
  let clienteLider: SupabaseClient;
  let clienteAdmin: SupabaseClient;

  beforeAll(async () => {
    const emailLider = `conc-reg-l-${sufixo}@teste.local`;
    const emailAdmin = `conc-reg-a-${sufixo}@teste.local`;
    const lider = await criarConta(admin, `Lider Regras ${sufixo}`, emailLider);
    await criarConta(admin, `Admin Regras ${sufixo}`, emailAdmin, "administrador");
    pessoa = await criarConta(admin, `Pessoa Regras ${sufixo}`, `conc-reg-p-${sufixo}@teste.local`);
    const { data: m } = await admin.from("ministerios").insert({ nome: `Teste Concorrência Regras ${sufixo}`, descricao: "" }).select("id").single();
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

  async function novaEdicao(preferido: number) {
    const { data: criada, error } = await clienteLider.rpc("criar_edicao", { p_ministerio: ministerio });
    expect(error).toBeNull();
    const { data: conjunto } = await clienteLider.rpc("ler_conjunto_regras", { p_ministerio: ministerio });
    const regra = (conjunto as { edicao: { regras: { codigo: string; revisao: number }[] } }).edicao.regras.find((r) => r.codigo === "limite_mensal")!;
    const { data: salva, error: erroSalvar } = await clienteLider.rpc("salvar_regra_edicao", {
      p_ministerio: ministerio, p_codigo: "limite_mensal", p_classificacao: "preferencia",
      p_parametros: { escopo: "pessoa", preferido, pode_ultrapassar_para: ["vaga_principal"] }, p_ativa: true, p_observacao: null, p_revisao_regra: regra.revisao,
    });
    expect(erroSalvar).toBeNull();
    return { id: (criada as { id: string }).id, revisaoDaVersao: (salva as { revisao_versao: number }).revisao_versao };
  }

  it(`em ${RODADAS} rodadas, duas publicações simultâneas: uma vale, a outra é recusada, e a numeração não pula nem repete`, async () => {
    for (let i = 0; i < RODADAS; i++) {
      const { revisaoDaVersao } = await novaEdicao(2 + (i % 5));
      const publicar = (cliente: SupabaseClient, nota: string) =>
        cliente.rpc("publicar_edicao", { p_ministerio: ministerio, p_revisao_validada: revisaoDaVersao, p_nota: nota, p_confirmar_base_mudada: false });
      const [a, b] = await Promise.all([publicar(clienteLider, "Do líder"), publicar(clienteAdmin, "Do administrador")]);
      const sucessos = [a, b].filter((r) => r.error === null);
      const recusadas = [a, b].filter((r) => r.error !== null);
      expect(sucessos, "exatamente uma publicação vale").toHaveLength(1);
      expect(recusadas[0].error!.message).toBe("edicao_inexistente");
    }
    const { data: versoes } = await admin.from("versoes_regras").select("numero").eq("ministerio_id", ministerio).not("numero", "is", null).order("numero");
    const numeros = (versoes ?? []).map((v) => v.numero as number);
    expect(numeros).toEqual(Array.from({ length: RODADAS + 1 }, (_, k) => k + 1)); // 1 (inicial) a RODADAS + 1, sem pular nem repetir
    const { count } = await admin.from("versoes_regras").select("*", { count: "exact", head: true }).eq("ministerio_id", ministerio).is("numero", null);
    expect(count, "nenhuma edição sobrou").toBe(0);
  });

  it("uma geração feita com a versão antiga, junto de uma publicação: vale ou é recusada, nunca registra a versão errada", async () => {
    const contagens = { geracaoValeu: 0, recusada: 0 };
    for (let i = 0; i < RODADAS; i++) {
      const data = dia(40 + i * 40);
      const { data: consulta } = await admin.from("consultas_disponibilidade").insert({ ministerio_id: ministerio, titulo: `Regras ${i}` }).select("id").single();
      await admin.from("datas_consulta").insert({ consulta_id: consulta!.id, ministerio_id: ministerio, data });
      const { data: retrato } = await clienteLider.rpc("ler_dados_louvor", { p_ministerio: ministerio, p_mes: data });
      const { versao, versao_regras: antiga } = retrato as { versao: string; versao_regras: { id: string } };
      const { revisaoDaVersao } = await novaEdicao(3);

      const gerar = () => clienteLider.rpc("salvar_geracao", {
        p_ministerio: ministerio, p_consulta: consulta!.id, p_versao: versao, p_versao_regras: antiga.id, p_substituir: true,
        p_resultado: { mes: data.slice(0, 7) + "-01", evento: "Culto", horario: "19:00", ministros: [], limitacoes: [], resumo: {},
                       escalas: [{ data, vagas: [{ funcao_id: funcao, rotulo: "Vocal 1", perfil_id: pessoa }] }] },
      });
      const publicar = () => clienteAdmin.rpc("publicar_edicao", { p_ministerio: ministerio, p_revisao_validada: revisaoDaVersao, p_nota: null, p_confirmar_base_mudada: false });
      const [geracao, publicacao] = await Promise.all([gerar(), publicar()]);

      expect(publicacao.error, "a publicação sempre vale").toBeNull();
      const { data: registrada } = await admin.from("geracoes_escala").select("versao_regras_id, mes").eq("ministerio_id", ministerio).single();
      if (geracao.error === null) {
        contagens.geracaoValeu++;
        expect(registrada?.versao_regras_id, "a geração que valeu usou e registrou a versão antiga").toBe(antiga.id);
      } else {
        contagens.recusada++;
        expect(geracao.error.message).toBe("regras_desatualizadas");
        const { count } = await admin.from("escalas").select("*", { count: "exact", head: true }).eq("ministerio_id", ministerio).eq("data", data);
        expect(count, "a geração recusada não deixou escala").toBe(0);
      }
    }
    console.info("[concorrência regras × geração]", contagens);
  });
});
