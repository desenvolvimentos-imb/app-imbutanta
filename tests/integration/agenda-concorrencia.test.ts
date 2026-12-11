// Feature 024: edição ao mesmo tempo em dois aparelhos. Só uma passa; a outra recebe conflito_versao e nada se perde (A17).
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { SENHA } from "../e2e/ajuda/informativos";
import { montarMatrizEstudos, type MatrizEstudos } from "../e2e/ajuda/estudos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

describe("agenda: concorrência", () => {
  const cfg = configLocal();
  let m: MatrizEstudos;
  let adm: SupabaseClient;

  beforeAll(async () => {
    m = await montarMatrizEstudos();
    adm = createClient(cfg.url, cfg.anon, opcoes);
    const { error } = await adm.auth.signInWithPassword({ email: m.atores.ADM.email, password: SENHA });
    if (error) throw error;
  }, 120_000);

  const novo = (titulo: string) =>
    adm.rpc("criar_evento", {
      p_ministerio: null, p_titulo: titulo, p_tipo: "culto", p_data: "2031-05-04", p_hora_inicio: "19:00", p_hora_fim: "20:00", p_dia_inteiro: false,
      p_local: null, p_link: null, p_descricao: null, p_so_lideranca: false, p_permite_reacoes: true, p_pede_presenca: false, p_repeticao: "nao_repete",
      p_repete_ate: null, p_avisar: false,
    });
  const edita = (evento: string, versao: number, titulo: string) =>
    adm.rpc("editar_evento", {
      p_evento: evento, p_versao: versao, p_escopo: "todas", p_ocorrencia: null, p_titulo: titulo, p_tipo: "culto", p_data: "2031-05-04", p_hora_inicio: "19:00",
      p_hora_fim: "20:00", p_dia_inteiro: false, p_local: null, p_link: null, p_descricao: null, p_so_lideranca: false, p_permite_reacoes: true,
      p_pede_presenca: false, p_repete_ate: null, p_avisar: false,
    });

  it("duas edições com a mesma versão: uma vence, a outra recebe conflito_versao", async () => {
    const criado = await novo("Concorrência da agenda");
    expect(criado.error).toBeNull();
    const evento = (criado.data as { evento_id: string }[])[0].evento_id;
    const [a, b] = await Promise.all([edita(evento, 1, "Aparelho A"), edita(evento, 1, "Aparelho B")]);
    const erros = [a, b].filter((r) => r.error);
    expect(erros).toHaveLength(1);
    expect(erros[0].error!.message).toMatch(/conflito_versao/);
    const { data } = await adm.from("agenda_leitura").select("titulo, versao").eq("evento_id", evento);
    expect(data).toHaveLength(1);
    expect(data![0].versao).toBe(2);
    expect(["Aparelho A", "Aparelho B"]).toContain(data![0].titulo);
    await adm.rpc("excluir_evento", { p_evento: evento });
  });
});
