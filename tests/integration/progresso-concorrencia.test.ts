// T009 (feature 017): marcar ao mesmo tempo resulta em UMA conclusão por pessoa e estudo (toque duplo, dois aparelhos), sem erro para as demais chamadas;
// pessoas diferentes marcando o mesmo estudo ficam com uma conclusão cada.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { clienteAdmin } from "../e2e/ajuda/admin";
import { SENHA } from "../e2e/ajuda/informativos";
import { montarMatrizEstudos, type MatrizEstudos } from "../e2e/ajuda/estudos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

describe("conclusão dos estudos: concorrência", () => {
  const cfg = configLocal();
  let m: MatrizEstudos;
  let px: SupabaseClient;
  let lx: SupabaseClient;

  beforeAll(async () => {
    m = await montarMatrizEstudos();
    const entrar = async (email: string) => {
      const cli = createClient(cfg.url, cfg.anon, opcoes);
      const { error } = await cli.auth.signInWithPassword({ email, password: SENHA });
      if (error) throw error;
      return cli;
    };
    [px, lx] = await Promise.all([entrar(m.atores.PX.email), entrar(m.atores.LX.email)]);
  }, 120_000);

  it("10 marcações simultâneas da mesma pessoa no mesmo estudo: uma só linha e nenhum erro", async () => {
    const respostas = await Promise.all(Array.from({ length: 10 }, () => px.rpc("marcar_conclusao_estudo", { p_estudo: m.estudos.X2 })));
    for (const r of respostas) expect(r.error).toBeNull();
    // Todas devolvem a MESMA data (a primeira vale).
    expect(new Set(respostas.map((r) => r.data)).size).toBe(1);
    const { data, error } = await clienteAdmin().from("conclusoes_estudo").select("pessoa_id").eq("estudo_id", m.estudos.X2).eq("pessoa_id", m.atores.PX.id);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("duas pessoas marcando o mesmo estudo ao mesmo tempo: uma conclusão para cada", async () => {
    const [a, b] = await Promise.all([
      px.rpc("marcar_conclusao_estudo", { p_estudo: m.estudos.G2 }),
      lx.rpc("marcar_conclusao_estudo", { p_estudo: m.estudos.G2 }),
    ]);
    expect(a.error).toBeNull();
    expect(b.error).toBeNull();
    const { data } = await clienteAdmin().from("conclusoes_estudo").select("pessoa_id").eq("estudo_id", m.estudos.G2).in("pessoa_id", [m.atores.PX.id, m.atores.LX.id]);
    expect(data).toHaveLength(2);
  });

  it("marcar e desmarcar em seguida deixam o estado final coerente (nunca duas linhas)", async () => {
    await Promise.all([
      px.rpc("marcar_conclusao_estudo", { p_estudo: m.estudos.G2 }),
      px.rpc("desmarcar_conclusao_estudo", { p_estudo: m.estudos.G2 }),
    ]);
    const { data } = await clienteAdmin().from("conclusoes_estudo").select("pessoa_id").eq("estudo_id", m.estudos.G2).eq("pessoa_id", m.atores.PX.id);
    expect((data ?? []).length).toBeLessThanOrEqual(1);
  });
});
