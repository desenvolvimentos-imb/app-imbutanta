// Feature 024: `datas_da_serie` (banco) e `datasDaSerie` (TypeScript, usado na prévia) têm de dar as MESMAS datas. O banco decide; a tela só mostra a prévia.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { datasDaSerie, ateMaximo } from "@/lib/agenda/repeticao";
import type { Repeticao } from "@/lib/agenda/tipos";
import { SENHA } from "../e2e/ajuda/informativos";
import { montarMatrizEstudos } from "../e2e/ajuda/estudos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

const casos: Array<[string, Repeticao, string | null]> = [
  ["2026-12-20", "nao_repete", null],
  ["2026-12-20", "semanal", "2027-01-10"],
  ["2026-12-20", "semanal", "2027-12-20"],
  ["2028-02-29", "semanal", "2029-02-28"],
  ["2026-12-20", "quinzenal", "2027-06-20"],
  ["2026-12-31", "quinzenal", "2027-12-31"],
  ["2026-01-31", "mensal", "2027-01-31"],
  ["2026-01-30", "mensal", "2026-12-30"],
  ["2026-01-29", "mensal", "2027-01-29"],
  ["2027-12-31", "mensal", "2028-12-31"],
  ["2028-01-31", "mensal", "2028-12-31"],
  ["2026-03-31", "mensal", "2027-03-31"],
  ["2026-12-10", "mensal", "2026-12-10"],
  ["2026-12-10", "semanal", "2026-12-10"],
  ["2026-11-30", "mensal", "2027-11-30"],
  ["2026-12-15", "mensal", "2027-12-15"],
  ["2026-05-31", "mensal", "2026-09-30"],
  ["2024-02-29", "mensal", "2025-02-28"],
  ["2026-06-30", "quinzenal", "2026-09-01"],
  ["2026-12-27", "semanal", "2027-01-03"],
];

describe("agenda: espelho da repetição", () => {
  const cfg = configLocal();
  let cliente: SupabaseClient;

  beforeAll(async () => {
    const m = await montarMatrizEstudos();
    cliente = createClient(cfg.url, cfg.anon, opcoes);
    const { error } = await cliente.auth.signInWithPassword({ email: m.atores.ADM.email, password: SENHA });
    if (error) throw error;
  }, 120_000);

  it.each(casos)("%s %s até %s: banco e tela concordam", async (inicio, regra, ate) => {
    const { data, error } = await cliente.rpc("datas_da_serie", { p_inicio: inicio, p_regra: regra, p_ate: ate });
    expect(error).toBeNull();
    expect(data as string[]).toEqual(datasDaSerie(inicio, regra, ate));
  });

  it("a data final máxima da tela é a do banco (um ano depois)", async () => {
    for (const inicio of ["2026-12-20", "2028-02-29", "2026-01-31"]) {
      const { data } = await cliente.rpc("datas_da_serie", { p_inicio: inicio, p_regra: "semanal", p_ate: ateMaximo(inicio) });
      expect((data as string[]).length).toBeGreaterThan(50);
    }
  });
});
