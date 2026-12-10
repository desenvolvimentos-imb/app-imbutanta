// Feature 024: dois toques ao mesmo tempo na mesma reação deixam UMA linha (a chave da tabela garante), sem erro para a pessoa.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { SENHA } from "../e2e/ajuda/informativos";
import { clienteAdmin } from "../e2e/ajuda/admin";
import { montarMatrizEstudos, type MatrizEstudos } from "../e2e/ajuda/estudos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

describe("agenda: reações simultâneas", () => {
  const cfg = configLocal();
  let m: MatrizEstudos;
  let pessoa: SupabaseClient;
  let ocorrencia = "";

  beforeAll(async () => {
    m = await montarMatrizEstudos();
    const admin = clienteAdmin();
    const { data: ev, error } = await admin.from("eventos").insert({ titulo: "Evento de teste simultâneo", tipo: "outro", primeira_data: "2031-07-01" }).select("id").single();
    if (error) throw error;
    const { data: oc } = await admin.from("ocorrencias_evento").insert({ evento_id: ev.id, data: "2031-07-01", dia_inteiro: true }).select("id").single();
    ocorrencia = oc!.id;
    pessoa = createClient(cfg.url, cfg.anon, opcoes);
    const { error: e2 } = await pessoa.auth.signInWithPassword({ email: m.atores.NM.email, password: SENHA });
    if (e2) throw e2;
  }, 120_000);

  it("20 toques simultâneos (emojis diferentes) terminam com uma única reação da pessoa", async () => {
    const emojis = ["curtir", "amei", "orar", "celebrar", "sorriso"];
    const resultados = await Promise.all(Array.from({ length: 20 }, (_, i) => pessoa.rpc("reagir", { p_ocorrencia: ocorrencia, p_emoji: emojis[i % 5] })));
    expect(resultados.every((r) => r.error === null)).toBe(true);
    const { count } = await clienteAdmin().from("reacoes_evento").select("*", { count: "exact", head: true }).eq("ocorrencia_id", ocorrencia);
    expect(count).toBe(1);
  });
});
