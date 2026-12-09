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

/** Os metadados de uma imagem (sem bytes): o que o leitor precisa para reservar o espaço, descrever e pedir a imagem pela rota. */
export type ImagemDoQuiz = { id: string; descricao: string; largura: number; altura: number };
export type AlternativaParaResponder = { id: string; texto: string; imagem?: ImagemDoQuiz | null };
export type PerguntaParaResponder = {
  id: string;
  enunciado: string;
  imagem?: ImagemDoQuiz | null;
  alternativas: AlternativaParaResponder[];
};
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
  return { quizId: data.id, versao: data.versao, perguntas: await comImagens(supabase, data.id, perguntas) };
}

type ClienteSupabase = Awaited<ReturnType<typeof criarClienteServidor>>;

/**
 * Junta as imagens (só os metadados, por colunas explícitas) às perguntas e alternativas. A RLS é a mesma do quiz: quem vê o quiz vê
 * as imagens. Nada aqui distingue a alternativa correta (o gabarito nem é lido) e a ordem vem da posição, não da imagem.
 */
async function comImagens(supabase: ClienteSupabase, quizId: string, perguntas: PerguntaParaResponder[]): Promise<PerguntaParaResponder[]> {
  const { data, error } = await supabase
    .from("imagens_quiz")
    .select("id, pergunta_id, alternativa_id, descricao, largura, altura")
    .eq("quiz_id", quizId);
  if (error) {
    console.error("[quiz] falha ao ler as imagens", error.message);
    throw new ErroConsultaQuiz();
  }
  const daPergunta = new Map<string, ImagemDoQuiz>();
  const daAlternativa = new Map<string, ImagemDoQuiz>();
  for (const i of data ?? []) {
    const imagem = { id: i.id, descricao: i.descricao, largura: i.largura, altura: i.altura };
    if (i.alternativa_id) daAlternativa.set(i.alternativa_id, imagem);
    else daPergunta.set(i.pergunta_id, imagem);
  }
  return perguntas.map((p) => ({
    ...p,
    ...(daPergunta.has(p.id) ? { imagem: daPergunta.get(p.id) } : {}),
    alternativas: p.alternativas.map((a) => ({ ...a, ...(daAlternativa.has(a.id) ? { imagem: daAlternativa.get(a.id) } : {}) })),
  }));
}

/**
 * Os bytes de UMA imagem (`leitura` ou `miniatura`) para a rota de imagem, ou `null` para tudo o que o banco nega ou não encontra
 * (a resposta é a mesma, por RF-022). Aqui NÃO há regra de acesso: quem decide é a RLS, pela função `ler_imagem_quiz`.
 */
export async function lerImagemQuiz(estudoId: string, imagemId: string, tamanho: "leitura" | "miniatura"): Promise<Buffer | null> {
  const supabase = await criarClienteServidor();
  const { data: sessao } = await supabase.auth.getSession();
  const token = sessao.session?.access_token;
  // Sem sessão não há o que ler (o proxy já manda o visitante para a entrada): mesmo "não encontrado".
  if (!token) return null;
  // O `supabase-js` leria o corpo como texto e estragaria o binário: o PostgREST só entrega os bytes crus com
  // `Accept: application/octet-stream`, por isso a chamada é direta (o mesmo caminho da imagem dos estudos).
  let resposta: Response;
  try {
    resposta = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/ler_imagem_quiz`, {
      method: "POST",
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/octet-stream",
      },
      body: JSON.stringify({ p_estudo: estudoId, p_imagem: imagemId, p_tamanho: tamanho }),
      cache: "no-store",
    });
  } catch (erro) {
    console.error("[quiz] falha ao ler imagem", erro);
    throw new ErroConsultaQuiz();
  }
  if (resposta.status === 401 || resposta.status === 403) return null;
  if (!resposta.ok) {
    console.error("[quiz] falha ao ler imagem", resposta.status);
    throw new ErroConsultaQuiz();
  }
  const bytes = Buffer.from(await resposta.arrayBuffer());
  // Nulo do banco: corpo vazio (204 ou 200 vazio) ou o literal `null`.
  if (bytes.length === 0 || bytes.toString("utf8") === "null") return null;
  return bytes;
}

// ===== Gestão (quem gerencia o estudo) =====
import type { PerguntaLida } from "@/lib/quiz/editor";

export type QuizParaEdicao = {
  quizId: string;
  situacao: "rascunho" | "publicado";
  versao: string;
  ministerioAtivo: boolean;
  perguntas: PerguntaLida[];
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
    perguntas: PerguntaLida[];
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
