// Ajuda para os testes do quiz (011): cria quizzes, perguntas, gabaritos e tentativas pelo cliente administrativo do Supabase
// LOCAL, sem passar pela interface, e monta a matriz (os atores e os estudos da 010 mais os 8 quizzes). Só dados fictícios.
// Serve aos testes de integração (por isso não importa o Playwright no topo, só o tipo `Page`).
import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { clienteAdmin } from "./admin";
import { montarMatrizEstudos, type CodigoDeEstudo, type MatrizEstudos, type SiglaDoAtorEstudo } from "./estudos";

const NENHUM = "00000000-0000-0000-0000-000000000000";

/** Apaga TODOS os quizzes (e, em cascata, perguntas, alternativas, gabaritos e tentativas). Só no Supabase local. */
export async function limparQuizzes() {
  const { error } = await clienteAdmin().from("quizzes").delete().neq("id", NENHUM);
  if (error) throw error;
}

export type PerguntaDireta = {
  enunciado: string;
  explicacao?: string | null;
  alternativas: string[];
  /** Posição (1 a N) da alternativa correta. */
  correta: number;
};

export type QuizCriado = {
  quizId: string;
  versao: string;
  perguntas: { id: string; enunciado: string; alternativas: { id: string; texto: string }[]; corretaId: string; explicacao: string | null }[];
};

/** O quiz padrão da massa: 3 perguntas de 3 alternativas, certas 2, 3 e 1. */
export function perguntasPadrao(rotulo = "Quiz"): PerguntaDireta[] {
  const certas = [2, 3, 1];
  return [1, 2, 3].map((n) => ({
    enunciado: `Pergunta ${n} do ${rotulo}?`,
    explicacao: `Explicação fictícia da pergunta ${n} (${rotulo}).`,
    alternativas: [1, 2, 3].map((m) => `Alternativa ${m} da pergunta ${n} (${rotulo})`),
    correta: certas[n - 1],
  }));
}

export async function criarQuizDireto(dados: {
  estudoId: string;
  estado?: "rascunho" | "publicado";
  perguntas?: PerguntaDireta[];
  versao?: string;
  criadoPor?: string | null;
  rotulo?: string;
}): Promise<QuizCriado> {
  const admin = clienteAdmin();
  const versao = dados.versao ?? randomUUID();
  const { data, error } = await admin
    .from("quizzes")
    .insert({ estudo_id: dados.estudoId, situacao: dados.estado ?? "publicado", versao, criado_por: dados.criadoPor ?? null })
    .select("id")
    .single();
  if (error || !data) throw error ?? new Error("quiz não criado");
  const quizId = data.id as string;
  const perguntas: QuizCriado["perguntas"] = [];
  for (const [i, p] of (dados.perguntas ?? perguntasPadrao(dados.rotulo)).entries()) {
    const perguntaId = randomUUID();
    const { error: e1 } = await admin.from("perguntas_quiz").insert({ id: perguntaId, quiz_id: quizId, posicao: i + 1, enunciado: p.enunciado });
    if (e1) throw e1;
    const alternativas = p.alternativas.map((texto, j) => ({ id: randomUUID(), texto, posicao: j + 1 }));
    const { error: e2 } = await admin
      .from("alternativas_quiz")
      .insert(alternativas.map((a) => ({ id: a.id, pergunta_id: perguntaId, posicao: a.posicao, texto: a.texto })));
    if (e2) throw e2;
    const corretaId = alternativas[p.correta - 1].id;
    const { error: e3 } = await admin
      .from("gabaritos_quiz")
      .insert({ pergunta_id: perguntaId, alternativa_id: corretaId, explicacao: p.explicacao ?? null });
    if (e3) throw e3;
    perguntas.push({ id: perguntaId, enunciado: p.enunciado, alternativas: alternativas.map(({ id, texto }) => ({ id, texto })), corretaId, explicacao: p.explicacao ?? null });
  }
  return { quizId, versao, perguntas };
}

export async function criarTentativaDireta(dados: { quizId: string; pessoaId: string; acertos: number; total: number; versao: string; em?: string }) {
  const { error } = await clienteAdmin()
    .from("tentativas_quiz")
    .insert({
      id: randomUUID(),
      quiz_id: dados.quizId,
      pessoa_id: dados.pessoaId,
      versao: dados.versao,
      acertos: dados.acertos,
      total: dados.total,
      ...(dados.em ? { criado_em: dados.em } : {}),
    });
  if (error) throw error;
}

// ===== A matriz (contracts/matriz-permissoes.md §2 e §3) =====

export const CODIGOS_DE_QUIZ = ["QG1", "QG2", "QG3", "QX1", "QX2", "QX3", "QY2", "QZ3"] as const;
export type CodigoDeQuiz = (typeof CODIGOS_DE_QUIZ)[number];

/** Estado do quiz e estudo sobre o qual cada um foi montado. */
const DO_QUIZ: Record<CodigoDeQuiz, { estudo: CodigoDeEstudo; estado: "rascunho" | "publicado" }> = {
  QG1: { estudo: "G1", estado: "rascunho" },
  QG2: { estudo: "G2", estado: "publicado" },
  QG3: { estudo: "G3", estado: "publicado" },
  QX1: { estudo: "X1", estado: "publicado" },
  QX2: { estudo: "X2", estado: "publicado" },
  QX3: { estudo: "X3", estado: "publicado" },
  QY2: { estudo: "Y2", estado: "rascunho" },
  QZ3: { estudo: "Z3", estado: "publicado" },
};

export type MatrizQuiz = MatrizEstudos & { quizzes: Record<CodigoDeQuiz, QuizCriado> };

/** Monta os 12 atores, os ministérios, os 10 estudos da 010 e os 8 quizzes; tentativas de ADM, PX, LX e NM em QG2 e de PX e LX em QX2. */
export async function montarMatrizQuiz(): Promise<MatrizQuiz> {
  const base = await montarMatrizEstudos();
  const quizzes = {} as MatrizQuiz["quizzes"];
  for (const codigo of CODIGOS_DE_QUIZ) {
    const { estudo, estado } = DO_QUIZ[codigo];
    quizzes[codigo] = await criarQuizDireto({ estudoId: base.estudos[estudo], estado, criadoPor: base.atores.ADM.id, rotulo: codigo });
  }
  const t = (quiz: CodigoDeQuiz, ator: SiglaDoAtorEstudo, acertos: number) =>
    criarTentativaDireta({ quizId: quizzes[quiz].quizId, pessoaId: base.atores[ator].id, acertos, total: 3, versao: quizzes[quiz].versao });
  await Promise.all([t("QG2", "ADM", 3), t("QG2", "PX", 2), t("QG2", "LX", 1), t("QG2", "NM", 0), t("QX2", "PX", 3), t("QX2", "LX", 2)]);
  return { ...base, quizzes };
}

/** Quem VÊ cada quiz (§3) entre os atores com conta. Quem gerencia vê o rascunho e o quiz publicado de estudo em rascunho. */
export const QUEM_VE_QUIZ: Record<CodigoDeQuiz, SiglaDoAtorEstudo[]> = {
  QG1: ["ADM"],
  QG2: ["ADM", "LX", "LY", "LXY", "PX", "REB", "EXP", "ENT", "NM", "PY"],
  QG3: ["ADM", "LX", "LY", "LXY", "PX", "REB", "EXP", "ENT", "NM", "PY"],
  QX1: ["ADM", "LX", "LXY"],
  QX2: ["ADM", "LX", "LXY", "PX", "REB", "ENT"],
  QX3: ["ADM", "LX", "LXY", "PX", "REB", "ENT"],
  QY2: ["ADM", "LY", "LXY"],
  QZ3: ["ADM"],
};

/** Quem ENVIA tentativa (Q4): quem lê o estudo como leitor E o quiz está publicado. Estudo em rascunho (QX1) ninguém. */
export const QUEM_ENVIA_QUIZ: Record<CodigoDeQuiz, SiglaDoAtorEstudo[]> = {
  QG1: [],
  QG2: QUEM_VE_QUIZ.QG2,
  QG3: QUEM_VE_QUIZ.QG3,
  QX1: [],
  QX2: QUEM_VE_QUIZ.QX2,
  QX3: QUEM_VE_QUIZ.QX3,
  QY2: [],
  QZ3: ["ADM"],
};

/** Abre a página do quiz de um estudo em tela de celular. */
export async function abrirQuizNoCelular(page: Page, estudoId: string) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/estudos/${estudoId}/quiz`);
}

/** As respostas para um quiz criado: `certas` = tudo certo; senão, a lista de posições (1 a N) marcadas por pergunta. */
export function respostasPara(quiz: QuizCriado, marcar: "certas" | number[]) {
  return quiz.perguntas.map((p, i) => ({
    pergunta_id: p.id,
    alternativa_id: marcar === "certas" ? p.corretaId : p.alternativas[marcar[i] - 1].id,
  }));
}
