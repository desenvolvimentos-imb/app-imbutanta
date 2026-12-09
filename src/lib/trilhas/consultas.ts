// Leituras de trilhas feitas no servidor (feature 019). Aqui NÃO há regra de acesso: o banco decide (RLS de `trilhas`, `passos_trilha`, `estudos` e
// `conclusoes_estudo` por baixo das visões `security_invoker`). Colunas explícitas, nunca `select *`; nenhuma consulta lê blocos nem texto de estudo (RF-035).
// Nada aqui devolve pessoa: o progresso é sempre o da própria pessoa que consulta.
import { criarClienteServidor } from "@/lib/supabase/server";

export class ErroConsultaTrilhas extends Error {
  constructor() {
    super("Não foi possível carregar as trilhas agora.");
    this.name = "ErroConsultaTrilhas";
  }
}

export type SituacaoDaTrilha = "rascunho" | "publicado" | "arquivado";

export type TrilhaLista = {
  id: string;
  ministerio_id: string | null;
  nome: string;
  descricao: string;
  situacao: SituacaoDaTrilha;
  comece_por_aqui: boolean;
  versao: number;
  atualizada_em: string;
  /** Passos cujo estudo está publicado e a pessoa pode ler. */
  disponiveis: number;
  /** Desses, quantos a PRÓPRIA pessoa concluiu. */
  concluidos: number;
  gerenciavel: boolean;
};

export type PassoDoLeitor = {
  trilha_id: string;
  estudo_id: string;
  posicao: number;
  observacao: string | null;
  titulo: string;
  concluido_em: string | null;
};

export type PassoDaGestao = {
  trilha_id: string;
  estudo_id: string;
  posicao: number;
  observacao: string | null;
  /** "Estudo indisponível" quando quem gerencia não pode ler o estudo (nunca o título dele). */
  titulo: string;
  situacao_estudo: "rascunho" | "publicado" | "arquivado" | "indisponivel";
};

export type TrilhaDoEstudo = { trilha_id: string; nome: string; posicao: number; disponiveis: number; proximo_id: string | null; proximo_titulo: string | null };
export type TotaisTrilha = { indisponivel: true } | { suficiente: false } | { suficiente: true; concluiram: number; com_acesso: number };

const COLUNAS_TRILHA =
  "id, ministerio_id, nome, descricao, situacao, comece_por_aqui, versao, atualizada_em, disponiveis, concluidos, gerenciavel";

/** As trilhas PUBLICADAS que a pessoa pode ler, em ordem de nome, com o progresso dela. */
export async function listarTrilhasDoLeitor(): Promise<TrilhaLista[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("trilhas_leitura").select(COLUNAS_TRILHA).eq("situacao", "publicado").order("nome").order("id");
  if (error) {
    console.error("[trilhas] falha ao listar", error.message);
    throw new ErroConsultaTrilhas();
  }
  return (data ?? []) as unknown as TrilhaLista[];
}

/** A trilha (de qualquer situação que a pessoa possa ler) ou `null`: inexistente e ilegível dão o mesmo resultado. */
export async function lerTrilha(id: string): Promise<TrilhaLista | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("trilhas_leitura").select(COLUNAS_TRILHA).eq("id", id).maybeSingle();
  if (error) {
    console.error("[trilhas] falha ao ler a trilha", error.message);
    throw new ErroConsultaTrilhas();
  }
  return (data as unknown as TrilhaLista | null) ?? null;
}

/** Os passos DISPONÍVEIS, na ordem, com a conclusão da própria pessoa. */
export async function listarPassosDoLeitor(trilhaId: string): Promise<PassoDoLeitor[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("passos_trilha_leitura")
    .select("trilha_id, estudo_id, posicao, observacao, titulo, concluido_em")
    .eq("trilha_id", trilhaId)
    .order("posicao");
  if (error) {
    console.error("[trilhas] falha ao listar os passos", error.message);
    throw new ErroConsultaTrilhas();
  }
  return (data ?? []) as unknown as PassoDoLeitor[];
}

/** Todos os passos, com a situação do estudo, para quem gerencia (editor e prévia de passos indisponíveis). */
export async function listarPassosDaGestao(trilhaId: string): Promise<PassoDaGestao[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("passos_trilha_gestao")
    .select("trilha_id, estudo_id, posicao, observacao, titulo, situacao_estudo")
    .eq("trilha_id", trilhaId)
    .order("posicao");
  if (error) {
    console.error("[trilhas] falha ao listar os passos da gestão", error.message);
    throw new ErroConsultaTrilhas();
  }
  return (data ?? []) as unknown as PassoDaGestao[];
}

/** A lista da gestão: tudo o que a pessoa gerencia (qualquer situação). A RLS já limita ao escopo dela. */
export async function listarTrilhasDaGestao(): Promise<TrilhaLista[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("trilhas_leitura").select(COLUNAS_TRILHA).eq("gerenciavel", true).order("nome").order("id");
  if (error) {
    console.error("[trilhas] falha ao listar a gestão", error.message);
    throw new ErroConsultaTrilhas();
  }
  return (data ?? []) as unknown as TrilhaLista[];
}

export type EscopoParaTrilha = { id: string; nome: string };

/** Ministérios ativos que a pessoa gerencia (administrador: todos): as opções de escopo na criação. */
export async function listarEscoposParaTrilha(): Promise<EscopoParaTrilha[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("ministerios_para_estudo");
  if (error) {
    console.error("[trilhas] falha ao listar escopos", error.message);
    throw new ErroConsultaTrilhas();
  }
  return (data ?? []) as EscopoParaTrilha[];
}

export type EstudoParaEscolher = { id: string; titulo: string; ministerio_id: string | null; ministerio_nome: string | null };

/** Estudos PUBLICADOS que cabem no escopo (igreja: só os da igreja; ministério: os da igreja e os dele). Só título: nunca o conteúdo. */
export async function listarEstudosParaTrilha(ministerioId: string | null): Promise<EstudoParaEscolher[]> {
  const supabase = await criarClienteServidor();
  let consulta = supabase.from("estudos_leitura").select("id, titulo, ministerio_id, ministerio_nome").eq("situacao", "publicado");
  consulta = ministerioId === null ? consulta.is("ministerio_id", null) : consulta.or(`ministerio_id.is.null,ministerio_id.eq.${ministerioId}`);
  const { data, error } = await consulta.order("titulo").order("id").limit(500);
  if (error) {
    console.error("[trilhas] falha ao listar estudos", error.message);
    throw new ErroConsultaTrilhas();
  }
  return (data ?? []) as EstudoParaEscolher[];
}

/** Para o aviso na página do estudo. Falha vira lista vazia: o estudo nunca deixa de abrir por causa do aviso. */
export async function lerTrilhasDoEstudo(estudoId: string): Promise<TrilhaDoEstudo[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("trilhas_do_estudo", { p_estudo: estudoId });
  if (error) {
    console.error("[trilhas] falha ao ler as trilhas do estudo", error.message);
    return [];
  }
  return (data ?? []) as TrilhaDoEstudo[];
}

/** A trilha "Comece por aqui" que ainda vale mostrar: há passos disponíveis e a pessoa ainda não concluiu todos. Falha vira `null`. */
export async function lerComecePorAqui(): Promise<TrilhaLista | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("trilhas_leitura")
    .select(COLUNAS_TRILHA)
    .eq("situacao", "publicado")
    .eq("comece_por_aqui", true)
    .maybeSingle();
  if (error) {
    console.error("[trilhas] falha ao ler o comece por aqui", error.message);
    return null;
  }
  const trilha = data as unknown as TrilhaLista | null;
  if (!trilha || trilha.disponiveis === 0 || trilha.concluidos >= trilha.disponiveis) return null;
  return trilha;
}

/** Totais para quem gerencia a trilha. Sem permissão ou falha: `null` (a tela não mostra o cartão). */
export async function lerTotaisTrilha(trilhaId: string): Promise<TotaisTrilha | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("totais_conclusao_trilha", { p_trilha: trilhaId });
  if (error || !data || typeof data !== "object") {
    if (error) console.error("[trilhas] falha ao ler os totais", error.message);
    return null;
  }
  const r = data as { indisponivel?: unknown; suficiente?: unknown; concluiram?: unknown; com_acesso?: unknown };
  if (r.indisponivel === true) return { indisponivel: true };
  if (r.suficiente !== true) return { suficiente: false };
  return { suficiente: true, concluiram: Number(r.concluiram ?? 0), com_acesso: Number(r.com_acesso ?? 0) };
}
