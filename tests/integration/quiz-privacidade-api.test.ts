// T061 (feature 011): privacidade dos resultados pela API pública, com sessões reais. Cada pessoa lê SÓ as próprias tentativas (nem o
// administrador vê as dos outros); `resumo_quiz` só para quem gerencia e sem número com menos de 3 pessoas; nenhuma resposta traz o
// identificador de outra pessoa. Todo "negado" tem controle positivo.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { SENHA } from "../e2e/ajuda/informativos";
import type { SiglaDoAtorEstudo } from "../e2e/ajuda/estudos";
import { criarTentativaDireta, montarMatrizQuiz, type MatrizQuiz } from "../e2e/ajuda/quiz";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

const ATORES: SiglaDoAtorEstudo[] = ["ADM", "LX", "PX", "NM", "EXP"];

describe("quiz: privacidade pela API pública", () => {
  const cfg = configLocal();
  let m: MatrizQuiz;
  const clientes = {} as Record<SiglaDoAtorEstudo, SupabaseClient>;
  const visitante = createClient(cfg.url, cfg.anon, opcoes);

  beforeAll(async () => {
    m = await montarMatrizQuiz();
    for (const sigla of ATORES) {
      const c = createClient(cfg.url, cfg.anon, opcoes);
      const { error } = await c.auth.signInWithPassword({ email: m.atores[sigla].email, password: SENHA });
      if (error) throw error;
      clientes[sigla] = c;
    }
  }, 120_000);

  const idDe = (s: SiglaDoAtorEstudo) => m.atores[s].id;

  for (const sigla of ["ADM", "LX", "PX", "NM"] as const) {
    it(`${sigla}: tentativas_quiz devolve só a linha dele e nenhuma resposta traz outra pessoa`, async () => {
      const r = await clientes[sigla].from("tentativas_quiz").select("*");
      expect(r.error).toBeNull();
      expect((r.data ?? []).length).toBeGreaterThan(0); // controle positivo: a própria tentativa existe
      for (const linha of r.data ?? []) expect(linha.pessoa_id).toBe(idDe(sigla));
      const texto = JSON.stringify(r.data);
      for (const outro of ATORES.filter((a) => a !== sigla)) expect(texto).not.toContain(idDe(outro));
      const v = await clientes[sigla].from("minhas_pontuacoes_quiz").select("*");
      expect(v.error).toBeNull();
      expect((v.data ?? []).length).toBeGreaterThan(0);
      expect(JSON.stringify(v.data)).not.toMatch(/pessoa_id/);
    });
  }

  it("EXP (sem tentativas na massa): nenhuma linha, sem erro (controle de que o filtro é por dono)", async () => {
    const r = await clientes.EXP.from("tentativas_quiz").select("*");
    expect(r.error).toBeNull();
    expect(r.data).toEqual([]);
  });

  it("visitante sem login: permissão negada em tentativas e pontuações", async () => {
    expect((await visitante.from("tentativas_quiz").select("id")).error?.code).toBe("42501");
    expect((await visitante.from("minhas_pontuacoes_quiz").select("quiz_id")).error?.code).toBe("42501");
  });

  it("ADM, G2: resumo com 4 pessoas traz número, e nada além de suficiente, pessoas e média", async () => {
    const r = await clientes.ADM.rpc("resumo_quiz", { p_estudo: m.estudos.G2 });
    expect(r.error).toBeNull();
    expect(r.data).toEqual({ suficiente: true, pessoas: 4, media_percentual: 50 });
  });

  it("resumo de QX2 (2 pessoas): só suficiente=false, sem número, para ADM e para o líder", async () => {
    for (const sigla of ["ADM", "LX"] as const) {
      const r = await clientes[sigla].rpc("resumo_quiz", { p_estudo: m.estudos.X2 });
      expect(r.error).toBeNull();
      expect(r.data).toEqual({ suficiente: false });
    }
  });

  it("PX (participante) e NM chamando resumo_quiz recebem sem_permissao; visitante, negado", async () => {
    for (const sigla of ["PX", "NM"] as const) {
      const r = await clientes[sigla].rpc("resumo_quiz", { p_estudo: m.estudos.X2 });
      expect(r.error?.message).toBe("sem_permissao");
    }
    expect((await visitante.rpc("resumo_quiz", { p_estudo: m.estudos.X2 })).error?.code).toBe("42501");
  });

  it("ao entrar a 3ª pessoa em QX2, o resumo passa a trazer o número", async () => {
    await criarTentativaDireta({ quizId: m.quizzes.QX2.quizId, pessoaId: idDe("EXP"), acertos: 1, total: 3, versao: m.quizzes.QX2.versao });
    const r = await clientes.LX.rpc("resumo_quiz", { p_estudo: m.estudos.X2 });
    expect(r.error).toBeNull();
    expect(r.data).toEqual({ suficiente: true, pessoas: 3, media_percentual: 67 });
  });
});
