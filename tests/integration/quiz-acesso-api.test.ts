// T014: o acesso ao quiz pela API pública (PostgREST), com sessões REAIS (login de verdade e JWT de verdade), contra o
// Supabase local. O teste do banco (107) prova a regra numa conexão só; este prova que ela vale por onde o navegador e qualquer
// pessoa com a chave pública chegam: quizzes, perguntas e alternativas seguem a matriz §3; o gabarito é inalcançável; as listas
// não trazem gabarito nem explicação; a correção só vem DEPOIS do envio; sem sessão não vem nada.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { SENHA } from "../e2e/ajuda/informativos";
import type { SiglaDoAtorEstudo } from "../e2e/ajuda/estudos";
import { CODIGOS_DE_QUIZ, montarMatrizQuiz, QUEM_ENVIA_QUIZ, QUEM_VE_QUIZ, respostasPara, type CodigoDeQuiz, type MatrizQuiz } from "../e2e/ajuda/quiz";
import { randomUUID } from "node:crypto";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY") };
}

const ATORES: SiglaDoAtorEstudo[] = ["ADM", "LX", "LY", "PX", "REB", "EXP", "ENT", "NM", "PEN"];

describe("quiz: acesso pela API pública, por pessoa (matriz §3)", () => {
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

  const ids = () => CODIGOS_DE_QUIZ.map((c) => m.quizzes[c].quizId);
  const codigoDe = (id: string) => CODIGOS_DE_QUIZ.find((c) => m.quizzes[c].quizId === id) as CodigoDeQuiz;
  const esperado = (sigla: SiglaDoAtorEstudo) => CODIGOS_DE_QUIZ.filter((c) => QUEM_VE_QUIZ[c].includes(sigla)).sort();

  for (const sigla of ATORES) {
    it(`${sigla}: quizzes, perguntas e alternativas mostram exatamente o que a matriz permite`, async () => {
      const q = await clientes[sigla].from("quizzes").select("id").in("id", ids());
      expect(q.error).toBeNull();
      expect((q.data ?? []).map((l) => codigoDe(l.id as string)).sort()).toEqual(esperado(sigla));

      const p = await clientes[sigla].from("perguntas_quiz").select("quiz_id").in("quiz_id", ids());
      expect(p.error).toBeNull();
      expect([...new Set((p.data ?? []).map((l) => codigoDe(l.quiz_id as string)))].sort()).toEqual(esperado(sigla));

      const todasAlt = CODIGOS_DE_QUIZ.flatMap((c) => m.quizzes[c].perguntas.map((x) => x.id));
      const a = await clientes[sigla].from("alternativas_quiz").select("pergunta_id").in("pergunta_id", todasAlt);
      expect(a.error).toBeNull();
      const vistos = new Set((a.data ?? []).map((l) => l.pergunta_id as string));
      const quizDaPergunta = (pid: string) => CODIGOS_DE_QUIZ.find((c) => m.quizzes[c].perguntas.some((x) => x.id === pid)) as CodigoDeQuiz;
      expect([...new Set([...vistos].map(quizDaPergunta))].sort()).toEqual(esperado(sigla));
    });

    it(`${sigla}: o gabarito é inalcançável (permissão negada, não "0 linhas")`, async () => {
      const g = await clientes[sigla].from("gabaritos_quiz").select("*");
      expect(g.error?.code).toBe("42501");
      expect(g.data).toBeNull();
      const g2 = await clientes[sigla].from("gabaritos_quiz").select("explicacao").limit(1);
      expect(g2.error?.code).toBe("42501");
    });

    it(`${sigla}: "criado_por" é recusado e as listas não trazem gabarito nem explicação`, async () => {
      const c = await clientes[sigla].from("quizzes").select("criado_por").limit(1);
      expect(c.error?.code).toBe("42501");
      const q = await clientes[sigla].from("quizzes").select("id, estudo_id, situacao, versao, atualizado_em, perguntas_quiz(id, posicao, enunciado, alternativas_quiz(id, posicao, texto))").in("id", ids());
      expect(q.error).toBeNull();
      const bruto = JSON.stringify(q.data);
      expect(bruto).not.toMatch(/Explicação fictícia/);
      expect(bruto).not.toMatch(/correta|gabarito|explicacao/i);
    });

    it(`${sigla}: não escreve em nenhuma tabela do quiz, nem em tentativas`, async () => {
      const q = m.quizzes.QG2;
      const r1 = await clientes[sigla].from("tentativas_quiz").insert({ id: randomUUID(), quiz_id: q.quizId, pessoa_id: m.atores[sigla].id, versao: q.versao, acertos: 3, total: 3 });
      expect(r1.error?.code).toBe("42501");
      const r2 = await clientes[sigla].from("quizzes").update({ situacao: "rascunho" }).eq("id", q.quizId);
      expect(r2.error?.code).toBe("42501");
      const r3 = await clientes[sigla].from("perguntas_quiz").delete().eq("quiz_id", q.quizId);
      expect(r3.error?.code).toBe("42501");
    });

    it(`${sigla}: vê só as próprias tentativas`, async () => {
      const { data, error } = await clientes[sigla].from("tentativas_quiz").select("pessoa_id").in("quiz_id", ids());
      expect(error).toBeNull();
      expect([...new Set((data ?? []).map((l) => l.pessoa_id as string))].filter((p) => p !== m.atores[sigla].id)).toEqual([]);
    });
  }

  it("o visitante (sem login) recebe permissão negada em tudo do quiz", async () => {
    for (const tabela of ["quizzes", "perguntas_quiz", "alternativas_quiz", "gabaritos_quiz", "tentativas_quiz"]) {
      const { error, data } = await visitante.from(tabela).select("*").limit(1);
      expect(error?.code, tabela).toBe("42501");
      expect(data, tabela).toBeNull();
    }
    const { error } = await visitante.rpc("enviar_tentativa_quiz", { p_tentativa: randomUUID(), p_quiz: m.quizzes.QG2.quizId, p_versao: m.quizzes.QG2.versao, p_respostas: [] });
    expect(error?.code).toBe("42501");
  });

  it("enviar: só quem a matriz permite envia; a correção vem junto da resposta, depois de gravar", async () => {
    for (const codigo of ["QG2", "QX2", "QX1", "QY2"] as CodigoDeQuiz[]) {
      for (const sigla of ["ADM", "LX", "LY", "PX", "NM", "PEN"] as SiglaDoAtorEstudo[]) {
        const quiz = m.quizzes[codigo];
        const { data, error } = await clientes[sigla].rpc("enviar_tentativa_quiz", {
          p_tentativa: randomUUID(),
          p_quiz: quiz.quizId,
          p_versao: quiz.versao,
          p_respostas: respostasPara(quiz, "certas"),
        });
        if (QUEM_ENVIA_QUIZ[codigo].includes(sigla)) {
          expect(error, `${sigla} envia ${codigo}`).toBeNull();
          expect(data.acertos).toBe(3);
          expect(data.itens[0].explicacao).toMatch(/Explicação fictícia/);
        } else {
          expect(error, `${sigla} não envia ${codigo}`).not.toBeNull();
          expect(data, `${sigla} não recebe correção de ${codigo}`).toBeNull();
        }
      }
    }
  });

  it("a função interna de correção não é executável por ninguém", async () => {
    const q = m.quizzes.QG2;
    const { error } = await clientes.ADM.rpc("corrigir_quiz_interna", { p_quiz: q.quizId, p_respostas: respostasPara(q, "certas") });
    expect(error).not.toBeNull();
    expect(["42501", "PGRST202"]).toContain(error?.code);
  });
});
