// Feature 024, regra A4: evento proibido e evento inexistente dão a MESMA resposta pela visão e pelas funções; visitante e conta pendente não leem nada.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { SENHA } from "../e2e/ajuda/informativos";
import { montarMatrizEstudos, type MatrizEstudos, type SiglaDoAtorEstudo } from "../e2e/ajuda/estudos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}
const INEXISTENTE = "00000000-0000-4000-8000-000000000000";

describe("agenda: acesso pela API", () => {
  const cfg = configLocal();
  let m: MatrizEstudos;
  let ocorrenciaDaLideranca = "";

  async function como(sigla: SiglaDoAtorEstudo): Promise<SupabaseClient> {
    const c = createClient(cfg.url, cfg.anon, opcoes);
    const { error } = await c.auth.signInWithPassword({ email: m.atores[sigla].email, password: SENHA });
    if (error) throw error;
    return c;
  }

  beforeAll(async () => {
    m = await montarMatrizEstudos();
    const adm = await como("ADM");
    const { data, error } = await adm.rpc("criar_evento", {
      p_ministerio: null, p_titulo: "Reunião só da liderança (teste)", p_tipo: "reuniao", p_data: "2031-06-01", p_hora_inicio: "19:00", p_hora_fim: "20:00",
      p_dia_inteiro: false, p_local: null, p_link: null, p_descricao: null, p_so_lideranca: true, p_permite_reacoes: true, p_pede_presenca: false,
      p_repeticao: "nao_repete", p_repete_ate: null, p_avisar: false,
    });
    if (error) throw error;
    ocorrenciaDaLideranca = (data as { ocorrencia_id: string }[])[0].ocorrencia_id;
  }, 120_000);

  const ler = async (c: SupabaseClient, id: string) => {
    const { data, error } = await c.from("agenda_leitura").select("ocorrencia_id").eq("ocorrencia_id", id).maybeSingle();
    return { data, erro: error?.message ?? null };
  };

  it("membro: evento só da liderança e evento inexistente são indistinguíveis na visão", async () => {
    const nm = await como("NM");
    expect(await ler(nm, ocorrenciaDaLideranca)).toEqual(await ler(nm, INEXISTENTE));
    expect((await ler(nm, ocorrenciaDaLideranca)).data).toBeNull();
  });

  it("membro: reações e presenças de evento proibido vêm vazias, como as de evento inexistente", async () => {
    const nm = await como("NM");
    for (const fn of ["reacoes_da_ocorrencia", "presencas_da_ocorrencia"]) {
      const a = await nm.rpc(fn, { p_ocorrencia: ocorrenciaDaLideranca });
      const b = await nm.rpc(fn, { p_ocorrencia: INEXISTENTE });
      expect(a.error).toBeNull();
      expect(a.data).toEqual(b.data);
      expect(a.data).toEqual([]);
    }
  });

  it("administrador lê o evento só da liderança", async () => {
    const adm = await como("ADM");
    expect((await ler(adm, ocorrenciaDaLideranca)).data).not.toBeNull();
  });

  it("conta pendente e visitante sem login não leem nada da agenda", async () => {
    const pen = await como("PEN");
    expect((await ler(pen, ocorrenciaDaLideranca)).data).toBeNull();
    const anonimo = createClient(cfg.url, cfg.anon, opcoes);
    const { data } = await anonimo.from("agenda_leitura").select("ocorrencia_id").limit(5);
    expect(data ?? []).toEqual([]);
  });
});
