// T058: o limite de 3 fixados por escopo vale mesmo com DUAS sessões reais fixando ao mesmo tempo. Cada rodada
// deixa o escopo com 2 fixados publicados e dispara, juntas, duas edições que fixariam o 3º: só uma pode
// vencer (a outra recebe `limite_fixados`) e o total final é exatamente 3. Escopos diferentes não se bloqueiam.
// Só dados fictícios.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { clienteAdmin } from "../e2e/ajuda/admin";
import { criarInformativoDireto, criarMinisterio, criarPessoa, SENHA, vincular, type Pessoa } from "../e2e/ajuda/informativos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const RODADAS = 5;

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

async function entrar(pessoa: Pessoa, url: string, anon: string): Promise<SupabaseClient> {
  const cliente = createClient(url, anon, opcoes);
  const { error } = await cliente.auth.signInWithPassword({ email: pessoa.email, password: SENHA });
  if (error) throw error;
  return cliente;
}

describe("informativos: o limite de 3 fixados com duas sessões ao mesmo tempo", () => {
  const cfg = configLocal();
  const admin = clienteAdmin();
  const sufixo = `${Date.now()}`.slice(-8);
  let adm: Pessoa, lx: Pessoa;
  let A: SupabaseClient, B: SupabaseClient, L1: SupabaseClient, L2: SupabaseClient;
  let X: { id: string };

  beforeAll(async () => {
    // outros testes (e o seed) podem ter deixado fixados: o escopo geral precisa começar sem nenhum
    const { error } = await admin.from("informativos").update({ fixado: false }).eq("fixado", true);
    if (error) throw error;
    adm = await criarPessoa("AdmFix", sufixo, { administrador: true });
    lx = await criarPessoa("LxFix", sufixo);
    X = await criarMinisterio(`Ministério Fix ${sufixo}`);
    await vincular(lx.id, X.id, "lider");
    A = await entrar(adm, cfg.url, cfg.anon);
    B = await entrar(adm, cfg.url, cfg.anon); // a mesma pessoa em dois aparelhos
    L1 = await entrar(lx, cfg.url, cfg.anon);
    L2 = await entrar(lx, cfg.url, cfg.anon);
  });

  const fixar = (cliente: SupabaseClient, id: string, rotulo: string) =>
    cliente.rpc("editar_informativo", {
      p_id: id,
      p_titulo: `Fixado ${rotulo}`,
      p_texto: "Texto fictício.",
      p_fixado: true,
      p_publico: false,
      p_validade: null,
    });

  const contarFixados = async (ministerioId: string | null) => {
    let consulta = admin.from("informativos").select("id", { count: "exact", head: true }).eq("fixado", true).eq("situacao", "publicado");
    consulta = ministerioId === null ? consulta.is("ministerio_id", null) : consulta.eq("ministerio_id", ministerioId);
    const { count, error } = await consulta;
    if (error) throw error;
    return count;
  };

  async function rodada(ministerioId: string | null, c1: SupabaseClient, c2: SupabaseClient, n: number) {
    await admin.from("informativos").update({ fixado: false }).eq("fixado", true).eq("situacao", "publicado")
      .filter("ministerio_id", ministerioId === null ? "is" : "eq", ministerioId === null ? null : ministerioId);
    for (const i of [1, 2]) {
      await criarInformativoDireto({ ministerioId, fixado: true, titulo: `Já fixado ${i} r${n} ${sufixo}` });
    }
    const a = await criarInformativoDireto({ ministerioId, titulo: `Disputa A r${n} ${sufixo}` });
    const b = await criarInformativoDireto({ ministerioId, titulo: `Disputa B r${n} ${sufixo}` });

    const [r1, r2] = await Promise.all([fixar(c1, a, `A${n}`), fixar(c2, b, `B${n}`)]);
    const erros = [r1.error?.message, r2.error?.message];
    expect(erros.filter((e) => e === undefined), `rodada ${n}: só uma vence`).toHaveLength(1);
    expect(erros.filter((e) => e === "limite_fixados"), `rodada ${n}: a outra recebe limite_fixados`).toHaveLength(1);
    expect(await contarFixados(ministerioId), `rodada ${n}: exatamente 3 fixados`).toBe(3);
  }

  it(`no escopo geral, ${RODADAS} rodadas: só uma de duas sessões fixa o último lugar`, async () => {
    for (let n = 1; n <= RODADAS; n++) await rodada(null, A, B, n);
  });

  it(`num ministério, ${RODADAS} rodadas: o mesmo vale para duas sessões do líder`, async () => {
    for (let n = 1; n <= RODADAS; n++) await rodada(X.id, L1, L2, n);
  });

  it("escopos diferentes não se bloqueiam: geral e ministério fixam ao mesmo tempo", async () => {
    await admin.from("informativos").update({ fixado: false }).eq("fixado", true);
    const g = await criarInformativoDireto({ ministerioId: null, titulo: `Geral livre ${sufixo}` });
    const m = await criarInformativoDireto({ ministerioId: X.id, titulo: `Min livre ${sufixo}` });
    const [rg, rm] = await Promise.all([fixar(A, g, "geral"), fixar(L1, m, "ministerio")]);
    expect(rg.error).toBeNull();
    expect(rm.error).toBeNull();
    expect(await contarFixados(null)).toBe(1);
    expect(await contarFixados(X.id)).toBe(1);
  });
});
