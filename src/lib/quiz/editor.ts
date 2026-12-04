// Lógica PURA do editor do quiz (sem React, sem rede): criar, reordenar, remover, marcar a correta, conferir antes de publicar.
// `validarParaPublicar` segue as MESMAS regras de `validar_quiz_para_publicar` (banco), com os mesmos campos e a mesma ordem:
// o editor mostra o problema antes de ir ao servidor e o banco é quem decide de verdade (risco R3 da spec).
import { mensagemQuizInvalido } from "@/lib/quiz/erros";
import { MAX_ALTERNATIVAS, MAX_PERGUNTAS, MIN_ALTERNATIVAS } from "@/lib/quiz/limites";

export type EditorAlternativa = { id: string; texto: string };
export type EditorPergunta = {
  id: string;
  enunciado: string;
  /** Sempre texto no editor ("" = sem explicação); vira `null` ao salvar. */
  explicacao: string;
  alternativas: EditorAlternativa[];
  corretaId: string | null;
};
export type EditorQuiz = EditorPergunta[];

/** O formato do JSON de `salvar_quiz` / `ler_quiz_para_edicao`. */
export type PerguntaServidor = {
  id: string;
  enunciado: string;
  explicacao: string | null;
  alternativas: EditorAlternativa[];
  correta_id: string | null;
};

const novoId = () => crypto.randomUUID();
const novaAlternativa = (): EditorAlternativa => ({ id: novoId(), texto: "" });

export function novaPergunta(): EditorPergunta {
  return { id: novoId(), enunciado: "", explicacao: "", alternativas: [novaAlternativa(), novaAlternativa()], corretaId: null };
}

/** Um quiz novo já nasce com uma pergunta de duas alternativas. */
export const novoQuiz = (): EditorQuiz => [novaPergunta()];

export const podeAdicionarPergunta = (q: EditorQuiz) => q.length < MAX_PERGUNTAS;
export const podeAdicionarAlternativa = (p: EditorPergunta) => p.alternativas.length < MAX_ALTERNATIVAS;

export function adicionarPergunta(q: EditorQuiz): EditorQuiz {
  return podeAdicionarPergunta(q) ? [...q, novaPergunta()] : q;
}

export function removerPergunta(q: EditorQuiz, id: string): EditorQuiz {
  return q.filter((p) => p.id !== id);
}

function mover<T extends { id: string }>(lista: T[], id: string, sentido: "subir" | "descer"): T[] {
  const i = lista.findIndex((x) => x.id === id);
  const j = sentido === "subir" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= lista.length) return lista;
  const copia = lista.slice();
  [copia[i], copia[j]] = [copia[j], copia[i]];
  return copia;
}

export const moverPergunta = (q: EditorQuiz, id: string, sentido: "subir" | "descer"): EditorQuiz => mover(q, id, sentido);

const naPergunta = (q: EditorQuiz, id: string, f: (p: EditorPergunta) => EditorPergunta): EditorQuiz =>
  q.map((p) => (p.id === id ? f(p) : p));

export function adicionarAlternativa(q: EditorQuiz, perguntaId: string): EditorQuiz {
  return naPergunta(q, perguntaId, (p) => (podeAdicionarAlternativa(p) ? { ...p, alternativas: [...p.alternativas, novaAlternativa()] } : p));
}

/** Remove a alternativa (nunca deixa menos de duas). Remover a correta deixa a pergunta SEM correta. */
export function removerAlternativa(q: EditorQuiz, perguntaId: string, alternativaId: string): EditorQuiz {
  return naPergunta(q, perguntaId, (p) => {
    if (p.alternativas.length <= MIN_ALTERNATIVAS) return p;
    return {
      ...p,
      alternativas: p.alternativas.filter((a) => a.id !== alternativaId),
      corretaId: p.corretaId === alternativaId ? null : p.corretaId,
    };
  });
}

/** Mover não mexe na correta: a marca vai com a alternativa (guardada por id, não por posição). */
export const moverAlternativa = (q: EditorQuiz, perguntaId: string, alternativaId: string, sentido: "subir" | "descer"): EditorQuiz =>
  naPergunta(q, perguntaId, (p) => ({ ...p, alternativas: mover(p.alternativas, alternativaId, sentido) }));

/** Só UMA correta por pergunta: marcar uma troca a anterior. */
export const marcarCorreta = (q: EditorQuiz, perguntaId: string, alternativaId: string): EditorQuiz =>
  naPergunta(q, perguntaId, (p) => (p.alternativas.some((a) => a.id === alternativaId) ? { ...p, corretaId: alternativaId } : p));

// Comparação de alternativas: sem diferenciar maiúsculas, acento e espaços (mesma regra do banco).
const normalizar = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

export type ProblemaDoQuiz = { pergunta: number; campo: string; mensagem: string };

/** O PRIMEIRO problema que impede publicar (ordem das perguntas e, em cada uma, dos campos), ou `null` se está completo. */
export function validarParaPublicar(q: EditorQuiz): ProblemaDoQuiz | null {
  const problema = (pergunta: number, campo: string): ProblemaDoQuiz => ({ pergunta, campo, mensagem: mensagemQuizInvalido(pergunta, campo) });
  if (q.length === 0) return problema(0, "quiz");
  for (const [i, p] of q.entries()) {
    const n = i + 1;
    if (p.enunciado.trim() === "") return problema(n, "enunciado");
    if (p.alternativas.length < MIN_ALTERNATIVAS) return problema(n, "alternativas");
    const vistas: string[] = [];
    for (const [m, a] of p.alternativas.entries()) {
      if (a.texto.trim() === "") return problema(n, `alternativa:${m + 1}`);
      const norma = normalizar(a.texto);
      if (vistas.includes(norma)) return problema(n, `repetida:${m + 1}`);
      vistas.push(norma);
    }
    if (!p.corretaId || !p.alternativas.some((a) => a.id === p.corretaId)) return problema(n, "correta");
  }
  return null;
}

export type SituacaoDoQuiz = "rascunho" | "publicado";

/** Quiz publicado só se lê; rascunho (ou ainda sem quiz) se edita. */
export function proximoEstado(situacao: SituacaoDoQuiz | null, acao: "editar"): "editavel" | "somente-leitura" {
  return acao === "editar" && situacao === "publicado" ? "somente-leitura" : "editavel";
}

/** Há diferença de conteúdo entre o salvo e o que está na tela? (decide o aviso ao sair) */
export const temAlteracoes = (salvo: EditorQuiz, atual: EditorQuiz): boolean => JSON.stringify(salvo) !== JSON.stringify(atual);

export function paraSalvar(q: EditorQuiz): PerguntaServidor[] {
  return q.map((p) => ({
    id: p.id,
    enunciado: p.enunciado,
    explicacao: p.explicacao.trim() === "" ? null : p.explicacao,
    alternativas: p.alternativas.map((a) => ({ id: a.id, texto: a.texto })),
    correta_id: p.corretaId,
  }));
}

export function deServidor(perguntas: PerguntaServidor[]): EditorQuiz {
  return perguntas.map((p) => ({
    id: p.id,
    enunciado: p.enunciado,
    explicacao: p.explicacao ?? "",
    alternativas: p.alternativas.map((a) => ({ id: a.id, texto: a.texto })),
    corretaId: p.correta_id,
  }));
}
