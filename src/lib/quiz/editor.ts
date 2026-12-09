// Lógica PURA do editor do quiz (sem React, sem rede): criar, reordenar, remover, marcar a correta, conferir antes de publicar.
// `validarParaPublicar` segue as MESMAS regras de `validar_quiz_para_publicar` (banco), com os mesmos campos e a mesma ordem:
// o editor mostra o problema antes de ir ao servidor e o banco é quem decide de verdade (risco R3 da spec).
import { mensagemQuizInvalido } from "@/lib/quiz/erros";
import { MAX_ALTERNATIVAS, MAX_IMAGENS_QUIZ, MAX_PERGUNTAS, MIN_ALTERNATIVAS } from "@/lib/quiz/limites";

/**
 * Imagem no editor. `id` é o do servidor quando já está salva; uma imagem NOVA (ainda só no navegador) usa um id local, que
 * `salvar-cliente.ts` troca pelo do servidor ao enviar. A descrição é obrigatória para salvar (RF-002).
 */
export type ImagemEditor = { id: string; descricao: string; largura: number; altura: number };
/** O formato do JSON de `salvar_quiz`: só o id e a descrição (largura e altura o banco já tem). */
export type ImagemServidor = { id: string; descricao: string };

// `imagem` é opcional de propósito: o quiz sem imagem tem o mesmo formato de antes (compatível com os quizzes e testes atuais).
export type EditorAlternativa = { id: string; texto: string; imagem?: ImagemEditor | null };
export type EditorPergunta = {
  id: string;
  enunciado: string;
  imagem?: ImagemEditor | null;
  /** Sempre texto no editor ("" = sem explicação); vira `null` ao salvar. */
  explicacao: string;
  alternativas: EditorAlternativa[];
  corretaId: string | null;
};
export type EditorQuiz = EditorPergunta[];

/** O formato do JSON de `salvar_quiz` / `ler_quiz_para_edicao`. */
export type AlternativaServidor = { id: string; texto: string; imagem?: ImagemServidor | null };
export type PerguntaServidor = {
  id: string;
  enunciado: string;
  imagem?: ImagemServidor | null;
  explicacao: string | null;
  alternativas: AlternativaServidor[];
  correta_id: string | null;
};
/** O que `ler_quiz_para_edicao` devolve: a imagem com as dimensões (o editor reserva o espaço da miniatura). */
export type ImagemLida = ImagemEditor;
export type AlternativaLida = { id: string; texto: string; imagem?: ImagemLida | null };
export type PerguntaLida = Omit<PerguntaServidor, "imagem" | "alternativas"> & { imagem?: ImagemLida | null; alternativas: AlternativaLida[] };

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

// Imagens (feature 016) -----------------------------------------------------------------------------------------------------------

/** Quantas imagens o quiz tem, somando as das perguntas e as das alternativas. */
export function contarImagens(q: EditorQuiz): number {
  return q.reduce((n, p) => n + (p.imagem ? 1 : 0) + p.alternativas.reduce((m, a) => m + (a.imagem ? 1 : 0), 0), 0);
}

/** Dá para acrescentar mais uma imagem? Trocar uma que já existe não conta como acrescentar. */
export const podeAdicionarImagem = (q: EditorQuiz) => contarImagens(q) < MAX_IMAGENS_QUIZ;

/** Todas as imagens do quiz, na ordem da tela: a da pergunta e depois as das alternativas. */
export function imagensDoQuiz(q: EditorQuiz): ImagemEditor[] {
  return q.flatMap((p) => [...(p.imagem ? [p.imagem] : []), ...p.alternativas.flatMap((a) => (a.imagem ? [a.imagem] : []))]);
}

/** Coloca, troca (`imagem` nova) ou remove (`null`) a imagem da pergunta. Acrescentar além do limite não faz nada. */
export function definirImagemPergunta(q: EditorQuiz, perguntaId: string, imagem: ImagemEditor | null): EditorQuiz {
  const atual = q.find((p) => p.id === perguntaId);
  if (!atual) return q;
  if (imagem && !atual.imagem && !podeAdicionarImagem(q)) return q;
  return naPergunta(q, perguntaId, (p) => withImagem(p, imagem));
}

/** Idem para a imagem de uma alternativa. */
export function definirImagemAlternativa(q: EditorQuiz, perguntaId: string, alternativaId: string, imagem: ImagemEditor | null): EditorQuiz {
  const alt = q.find((p) => p.id === perguntaId)?.alternativas.find((a) => a.id === alternativaId);
  if (!alt) return q;
  if (imagem && !alt.imagem && !podeAdicionarImagem(q)) return q;
  return naPergunta(q, perguntaId, (p) => ({
    ...p,
    alternativas: p.alternativas.map((a) => (a.id === alternativaId ? withImagem(a, imagem) : a)),
  }));
}

/** Muda só a descrição de uma imagem (pergunta: `alternativaId` ausente). */
export function mudarDescricaoImagem(q: EditorQuiz, perguntaId: string, alternativaId: string | null, descricao: string): EditorQuiz {
  const imagem = alternativaId
    ? q.find((p) => p.id === perguntaId)?.alternativas.find((a) => a.id === alternativaId)?.imagem
    : q.find((p) => p.id === perguntaId)?.imagem;
  if (!imagem) return q;
  const nova = { ...imagem, descricao };
  return alternativaId ? definirImagemAlternativa(q, perguntaId, alternativaId, nova) : definirImagemPergunta(q, perguntaId, nova);
}

// Sem a chave quando não há imagem: o quiz sem imagem continua com o formato de antes.
function withImagem<T extends { imagem?: ImagemEditor | null }>(item: T, imagem: ImagemEditor | null): T {
  const { imagem: _antiga, ...resto } = item;
  void _antiga;
  return (imagem ? { ...resto, imagem } : resto) as T;
}

/** Troca os ids locais das imagens pelos que o servidor deu (`mapa`: id local -> id do servidor). */
export function trocarIdsDasImagens(q: EditorQuiz, mapa: Record<string, string>): EditorQuiz {
  const troca = (i: ImagemEditor | null | undefined) => (i ? { ...i, id: mapa[i.id] ?? i.id } : i);
  return q.map((p) => {
    const base = withImagem(p, troca(p.imagem) ?? null);
    return { ...base, alternativas: p.alternativas.map((a) => withImagem(a, troca(a.imagem) ?? null)) };
  });
}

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
    if (p.imagem && p.imagem.descricao.trim() === "") return problema(n, "imagem");
    if (p.alternativas.length < MIN_ALTERNATIVAS) return problema(n, "alternativas");
    const vistas: string[] = [];
    for (const [m, a] of p.alternativas.entries()) {
      if (a.texto.trim() === "") return problema(n, `alternativa:${m + 1}`);
      if (a.imagem && a.imagem.descricao.trim() === "") return problema(n, `imagem:${m + 1}`);
      const norma = normalizar(a.texto);
      if (vistas.includes(norma)) return problema(n, `repetida:${m + 1}`);
      vistas.push(norma);
    }
    if (!p.corretaId || !p.alternativas.some((a) => a.id === p.corretaId)) return problema(n, "correta");
  }
  return null;
}

/**
 * O primeiro problema de DESCRIÇÃO que impede SALVAR (diferente de publicar: o rascunho pode estar incompleto, mas uma imagem
 * nunca é aceita sem descrição, RF-002). Mesma ordem e mesmos campos de `validarParaPublicar` e do banco.
 */
export function primeiraImagemSemDescricao(q: EditorQuiz): ProblemaDoQuiz | null {
  const problema = (pergunta: number, campo: string): ProblemaDoQuiz => ({ pergunta, campo, mensagem: mensagemQuizInvalido(pergunta, campo) });
  for (const [i, p] of q.entries()) {
    if (p.imagem && p.imagem.descricao.trim() === "") return problema(i + 1, "imagem");
    for (const [m, a] of p.alternativas.entries()) {
      if (a.imagem && a.imagem.descricao.trim() === "") return problema(i + 1, `imagem:${m + 1}`);
    }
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

const imagemParaSalvar = (i: ImagemEditor | null | undefined): { imagem: ImagemServidor } | Record<string, never> =>
  i ? { imagem: { id: i.id, descricao: i.descricao.trim() } } : {};

export function paraSalvar(q: EditorQuiz): PerguntaServidor[] {
  return q.map((p) => ({
    id: p.id,
    enunciado: p.enunciado,
    ...imagemParaSalvar(p.imagem),
    explicacao: p.explicacao.trim() === "" ? null : p.explicacao,
    alternativas: p.alternativas.map((a) => ({ id: a.id, texto: a.texto, ...imagemParaSalvar(a.imagem) })),
    correta_id: p.corretaId,
  }));
}

const imagemDoServidor = (i: ImagemLida | null | undefined): { imagem: ImagemEditor } | Record<string, never> => (i ? { imagem: i } : {});

export function deServidor(perguntas: PerguntaLida[]): EditorQuiz {
  return perguntas.map((p) => ({
    id: p.id,
    enunciado: p.enunciado,
    ...imagemDoServidor(p.imagem),
    explicacao: p.explicacao ?? "",
    alternativas: p.alternativas.map((a) => ({ id: a.id, texto: a.texto, ...imagemDoServidor(a.imagem) })),
    corretaId: p.correta_id,
  }));
}
