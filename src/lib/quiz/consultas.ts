// Leituras do quiz feitas no servidor. Aqui NÃO há regra de acesso: quem vê o quê é decidido pelo banco (RLS de `quizzes`,
// que herda a de `estudos`). Esta camada só chama e devolve tipos. Sempre COLUNAS EXPLÍCITAS e o tipo de pergunta NEM TEM o
// campo do gabarito: o leitor não recebe a resposta certa nem a explicação antes de enviar (D1), e `gabaritos_quiz` não é
// legível por ninguém. Toda leitura é dinâmica (sem cache).
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Pontuacao, ResumoQuiz } from "@/lib/quiz/pontuacao";

/** Erro com mensagem segura; o detalhe técnico vai só para o log do servidor. */
export class ErroConsultaQuiz extends Error {
  constructor() {
    super("Não foi possível carregar o quiz agora.");
    this.name = "ErroConsultaQuiz";
  }
}

export type PontuacoesProprias = { ultima: Pontuacao; melhor: Pontuacao; tentativas: number };
export type BlocoQuizDados = { quizId: string; versao: string; perguntas: number; pontuacoes: PontuacoesProprias | null };

export type AlternativaParaResponder = { id: string; texto: string };
export type PerguntaParaResponder = { id: string; enunciado: string; alternativas: AlternativaParaResponder[] };
export type QuizParaResponder = { quizId: string; versao: string; perguntas: PerguntaParaResponder[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A última e a melhor pontuação de QUEM consulta neste quiz (a visão só devolve as linhas da própria pessoa), ou `null` sem tentativa. */
export async function lerMinhasPontuacoes(quizId: string): Promise<PontuacoesProprias | null> {
  if (!UUID.test(quizId)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("minhas_pontuacoes_quiz")
    .select("ultima_acertos, ultima_total, ultima_em, melhor_acertos, melhor_total, melhor_em, tentativas")
    .eq("quiz_id", quizId)
    .maybeSingle();
  if (error) {
    console.error("[quiz] falha ao ler as pontuações", error.message);
    throw new ErroConsultaQuiz();
  }
  if (!data) return null;
  return {
    ultima: { acertos: data.ultima_acertos, total: data.ultima_total, em: data.ultima_em },
    melhor: { acertos: data.melhor_acertos, total: data.melhor_total, em: data.melhor_em },
    tentativas: data.tentativas,
  };
}

/** O bloco "Quiz" do fim do estudo: só o quiz PUBLICADO que a pessoa pode ver, com a contagem de perguntas. */
export async function lerBlocoQuiz(estudoId: string): Promise<BlocoQuizDados | null> {
  if (!UUID.test(estudoId)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("quizzes")
    .select("id, versao, situacao")
    .eq("estudo_id", estudoId)
    .maybeSingle();
  if (error) {
    console.error("[quiz] falha ao ler o bloco", error.message);
    throw new ErroConsultaQuiz();
  }
  if (!data || data.situacao !== "publicado") return null;
  const { count, error: erroContagem } = await supabase
    .from("perguntas_quiz")
    .select("id", { count: "exact", head: true })
    .eq("quiz_id", data.id);
  if (erroContagem) {
    console.error("[quiz] falha ao contar perguntas", erroContagem.message);
    throw new ErroConsultaQuiz();
  }
  return { quizId: data.id, versao: data.versao, perguntas: count ?? 0, pontuacoes: await lerMinhasPontuacoes(data.id) };
}

/**
 * O quiz publicado do estudo, com perguntas e alternativas na ordem e SEM gabarito, ou `null` quando não existe, está em
 * rascunho ou a pessoa não pode ver (a tela é a mesma nos três casos).
 */
export async function lerQuizParaResponder(estudoId: string): Promise<QuizParaResponder | null> {
  if (!UUID.test(estudoId)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("quizzes")
    .select("id, versao, situacao, perguntas_quiz(id, posicao, enunciado, alternativas_quiz(id, posicao, texto))")
    .eq("estudo_id", estudoId)
    .maybeSingle();
  if (error) {
    console.error("[quiz] falha ao ler o quiz", error.message);
    throw new ErroConsultaQuiz();
  }
  if (!data || data.situacao !== "publicado") return null;
  type Linha = { id: string; posicao: number; enunciado: string; alternativas_quiz: { id: string; posicao: number; texto: string }[] };
  const perguntas = ((data.perguntas_quiz ?? []) as Linha[])
    .slice()
    .sort((a, b) => a.posicao - b.posicao)
    .map((p) => ({
      id: p.id,
      enunciado: p.enunciado,
      alternativas: p.alternativas_quiz
        .slice()
        .sort((a, b) => a.posicao - b.posicao)
        .map((a) => ({ id: a.id, texto: a.texto })),
    }));
  if (perguntas.length === 0) return null;
  return { quizId: data.id, versao: data.versao, perguntas };
}

// ===== Gestão (quem gerencia o estudo) =====
import type { PerguntaServidor } from "@/lib/quiz/editor";

export type QuizParaEdicao = {
  quizId: string;
  situacao: "rascunho" | "publicado";
  versao: string;
  ministerioAtivo: boolean;
  perguntas: PerguntaServidor[];
};

/**
 * O quiz inteiro COM o gabarito, para o editor e a prévia (`ler_quiz_para_edicao`). Só quem gerencia o estudo recebe; para os
 * demais o banco recusa e esta função devolve `null` (a tela é a mesma de "não disponível"). `null` também quando o estudo não
 * tem quiz.
 */
export async function lerQuizParaEdicao(estudoId: string): Promise<QuizParaEdicao | null> {
  if (!UUID.test(estudoId)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("ler_quiz_para_edicao", { p_estudo: estudoId });
  if (error) {
    if (error.message === "sem_permissao" || error.message === "nao_encontrado") return null;
    console.error("[quiz] falha ao ler para edição", error.message);
    throw new ErroConsultaQuiz();
  }
  const d = data as {
    quiz_id: string;
    situacao: "rascunho" | "publicado";
    versao: string;
    ministerio_ativo: boolean;
    perguntas: PerguntaServidor[];
  } | null;
  if (!d) return null;
  return { quizId: d.quiz_id, situacao: d.situacao, versao: d.versao, ministerioAtivo: d.ministerio_ativo, perguntas: d.perguntas };
}

/** O cartão "Quiz" da gestão: estado e número de perguntas (sem gabarito), pela mesma regra de leitura do banco. */
export async function estadoDoQuizParaGestao(estudoId: string): Promise<{ situacao: "rascunho" | "publicado"; perguntas: number } | null> {
  if (!UUID.test(estudoId)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("quizzes").select("id, situacao").eq("estudo_id", estudoId).maybeSingle();
  if (error) {
    console.error("[quiz] falha ao ler o estado", error.message);
    throw new ErroConsultaQuiz();
  }
  if (!data) return null;
  const { count, error: erroContagem } = await supabase.from("perguntas_quiz").select("id", { count: "exact", head: true }).eq("quiz_id", data.id);
  if (erroContagem) {
    console.error("[quiz] falha ao contar perguntas", erroContagem.message);
    throw new ErroConsultaQuiz();
  }
  return { situacao: data.situacao, perguntas: count ?? 0 };
}

/**
 * O resumo do quiz para quem gerencia (`resumo_quiz`): `{ suficiente: false }` com menos de 3 pessoas, SEM número. Quem não gerencia
 * (ou estudo inexistente) recebe `null`; a tela simplesmente não mostra o resumo.
 */
export async function lerResumoQuiz(estudoId: string): Promise<ResumoQuiz | null> {
  if (!UUID.test(estudoId)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("resumo_quiz", { p_estudo: estudoId });
  if (error) {
    if (error.message === "sem_permissao" || error.message === "nao_encontrado") return null;
    console.error("[quiz] falha ao ler o resumo", error.message);
    throw new ErroConsultaQuiz();
  }
  const d = data as { suficiente?: boolean; pessoas?: number; media_percentual?: number } | null;
  if (!d) return null;
  if (d.suficiente === true && typeof d.pessoas === "number" && typeof d.media_percentual === "number") {
    return { suficiente: true, pessoas: d.pessoas, media_percentual: d.media_percentual };
  }
  return { suficiente: false };
}
