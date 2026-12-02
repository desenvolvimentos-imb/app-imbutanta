// Leituras de informativos feitas no servidor. Aqui NÃO há regra de acesso: quem pode ler o quê é
// decidido pelo banco (RLS da tabela `informativos`, por baixo da visão `informativos_leitura`, e
// funções de gestão). Esta camada só chama e devolve tipos; se a regra mudar, muda no banco.
// Toda leitura é dinâmica (sem cache de página): publicar, arquivar e excluir valem na próxima
// abertura ou atualização da lista (CS-008).
import { criarClienteServidor } from "@/lib/supabase/server";
import { LIMITE_PADRAO, type FiltroEscopoGestao, type FiltroLista, type SituacaoGestao } from "@/lib/informativos/validacao";

/** Erro com mensagem segura; o detalhe técnico vai só para o log do servidor. */
export class ErroConsultaInformativo extends Error {
  constructor() {
    super("Não foi possível carregar os informativos agora.");
    this.name = "ErroConsultaInformativo";
  }
}

export type SituacaoInformativo = "rascunho" | "publicado" | "arquivado";

/** Uma linha da visão `informativos_leitura` (o que os leitores enxergam; sem `publico` nem `criado_por`). */
export type InformativoLeitura = {
  id: string;
  ministerio_id: string | null;
  /** Nulo no informativo geral. */
  ministerio_nome: string | null;
  titulo: string;
  texto: string;
  /** Primeiros 400 caracteres do texto; o corte final (~160) é de `gerarTrecho`. */
  trecho: string;
  situacao: SituacaoInformativo;
  /** Considera a validade: publicado com validade vencida vale como arquivado. */
  situacao_efetiva: SituacaoInformativo;
  fixado: boolean;
  validade: string | null;
  publicado_em: string | null;
  editado_em: string | null;
  /** Publicado há 7 dias ou menos (em São Paulo). */
  novo: boolean;
  imagem_alt: string | null;
  imagem_versao: string | null;
};

const COLUNAS_LISTA =
  "id, ministerio_id, ministerio_nome, titulo, trecho, situacao, situacao_efetiva, fixado, validade, publicado_em, editado_em, novo, imagem_alt, imagem_versao";
const COLUNAS_LEITURA = `${COLUNAS_LISTA}, texto`;

export type ItemDaLista = Omit<InformativoLeitura, "texto">;

export type PaginaDeInformativos = { itens: ItemDaLista[]; temMais: boolean };

type Escopo = { tipo: "geral" } | { tipo: "ministerio"; id: string };

/**
 * Lista principal (`arquivados: false`: publicados que a pessoa pode ler, fixados no topo) ou a seção
 * "Arquivados" (`arquivados: true`). Pede um a mais que o limite para saber se há "Mostrar mais".
 */
export async function listarInformativos(opcoes: {
  filtro?: FiltroLista;
  arquivados?: boolean;
  limite?: number;
}): Promise<PaginaDeInformativos> {
  const { filtro = { tipo: "todos" }, arquivados = false, limite = LIMITE_PADRAO } = opcoes;
  const supabase = await criarClienteServidor();
  let consulta = supabase
    .from("informativos_leitura")
    .select(COLUNAS_LISTA)
    .eq("situacao_efetiva", arquivados ? "arquivado" : "publicado");
  if (filtro.tipo === "gerais") consulta = consulta.is("ministerio_id", null);
  if (filtro.tipo === "ministerio") consulta = consulta.eq("ministerio_id", filtro.id);
  if (!arquivados) consulta = consulta.order("fixado", { ascending: false });
  const { data, error } = await consulta
    .order("publicado_em", { ascending: false })
    .order("id", { ascending: true })
    .limit(limite + 1);
  if (error) {
    console.error("[informativos] falha ao listar", error.message);
    throw new ErroConsultaInformativo();
  }
  const linhas = (data ?? []) as unknown as ItemDaLista[];
  return { itens: linhas.slice(0, limite), temMais: linhas.length > limite };
}

/**
 * Ministérios para o filtro de "Arquivados": os que têm arquivados que a pessoa pode ler, tirados dos próprios
 * itens (inclui ministérios desativados, que já não aparecem nos botões da lista principal).
 */
export async function listarMinisteriosDosArquivados(): Promise<MinisterioDoFiltro[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("informativos_leitura")
    .select("ministerio_id, ministerio_nome")
    .eq("situacao_efetiva", "arquivado")
    .not("ministerio_id", "is", null);
  if (error) {
    console.error("[informativos] falha ao listar ministérios dos arquivados", error.message);
    throw new ErroConsultaInformativo();
  }
  const porId = new Map<string, string>();
  for (const l of (data ?? []) as { ministerio_id: string; ministerio_nome: string | null }[]) {
    if (l.ministerio_nome) porId.set(l.ministerio_id, l.ministerio_nome);
  }
  return [...porId].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Um informativo completo, ou `null` se não existe OU a pessoa não pode ler (a tela é a mesma). */
export async function lerInformativo(id: string): Promise<InformativoLeitura | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("informativos_leitura")
    .select(COLUNAS_LEITURA)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    // Id mal formado também cai aqui: para a pessoa é "não encontrado", como qualquer outro.
    if (error.code === "22P02") return null;
    console.error("[informativos] falha ao ler", error.message);
    throw new ErroConsultaInformativo();
  }
  return (data as unknown as InformativoLeitura | null) ?? null;
}

export type MinisterioDoFiltro = { id: string; nome: string };

/**
 * Ministérios para os botões de filtro: os de que a pessoa participa (ou lidera) e, para o
 * administrador, todos os ministérios ativos.
 */
export async function listarMinisteriosDoFiltro(): Promise<MinisterioDoFiltro[]> {
  const supabase = await criarClienteServidor();
  const { data: usuario } = await supabase.auth.getUser();
  const uid = usuario.user?.id;
  if (!uid) return [];

  const { data: perfil } = await supabase.from("perfis").select("papel").eq("id", uid).maybeSingle();
  if (perfil?.papel === "administrador") {
    const { data, error } = await supabase.from("ministerios").select("id, nome").eq("ativo", true).order("nome");
    if (error) {
      console.error("[informativos] falha ao listar ministérios", error.message);
      throw new ErroConsultaInformativo();
    }
    return (data ?? []) as MinisterioDoFiltro[];
  }

  // O nome vem da própria tabela de ministérios (ativos). Ministério desativado some do filtro, mas
  // o que ele publicou continua em "Todos" e em "Arquivados".
  const { data, error } = await supabase
    .from("participacoes_ministerio")
    .select("ministerios!inner(id, nome, ativo)")
    .eq("perfil_id", uid);
  if (error) {
    console.error("[informativos] falha ao listar ministérios", error.message);
    throw new ErroConsultaInformativo();
  }
  const ministerios = (data ?? [])
    .flatMap((p) => (Array.isArray(p.ministerios) ? p.ministerios : [p.ministerios]))
    .filter((m): m is { id: string; nome: string; ativo: boolean } => !!m && m.ativo)
    .map(({ id, nome }) => ({ id, nome }));
  return ministerios.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

// ===== Gestão (só devolve a quem pode gerir; para os demais, vazio ou nulo) =====

export type ItemDaGestao = {
  id: string;
  ministerio_id: string | null;
  ministerio_nome: string | null;
  titulo: string;
  situacao: SituacaoInformativo;
  situacao_efetiva: SituacaoInformativo;
  fixado: boolean;
  publico: boolean;
  validade: string | null;
  publicado_em: string | null;
  editado_em: string | null;
  criado_em: string;
  atualizado_em: string;
  tem_imagem: boolean;
};

export type InformativoParaGestao = Omit<InformativoLeitura, "trecho" | "novo"> & {
  publico: boolean;
  tem_imagem?: boolean;
  criado_em: string;
  atualizado_em: string;
};

async function chamar<T>(nome: string, argumentos: Record<string, unknown> = {}): Promise<T> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(nome, argumentos);
  if (error) {
    console.error(`[informativos] falha em ${nome}`, error.message);
    throw new ErroConsultaInformativo();
  }
  return data as T;
}

/** Tela "Gerenciar informativos": o que a pessoa gere, inclusive rascunhos, com filtros. */
export async function listarGestao(opcoes: {
  escopo?: FiltroEscopoGestao;
  situacao?: SituacaoGestao | null;
  limite?: number;
}): Promise<PaginaDaGestao> {
  const { escopo = { tipo: "todos" }, situacao = null, limite = LIMITE_PADRAO } = opcoes;
  const linhas =
    (await chamar<ItemDaGestao[] | null>("listar_informativos_gestao", {
      p_escopo: escopo.tipo,
      p_ministerio: escopo.tipo === "ministerio" ? escopo.id : null,
      p_situacao: situacao,
      p_limite: Math.min(limite + 1, 100),
    })) ?? [];
  return { itens: linhas.slice(0, limite), temMais: linhas.length > limite };
}

export type PaginaDaGestao = { itens: ItemDaGestao[]; temMais: boolean };

/** Um informativo para editar ou visualizar: `null` se a pessoa não o gere (ou não existe). */
export async function lerParaGestao(id: string): Promise<InformativoParaGestao | null> {
  const linha = await chamar<InformativoParaGestao | InformativoParaGestao[] | null>("ler_informativo_gestao", {
    p_id: id,
  });
  const unica = Array.isArray(linha) ? linha[0] : linha;
  return unica?.id ? unica : null;
}

/** Ministérios ativos em que a pessoa pode CRIAR informativos (o escopo "geral" é decidido pela tela). */
export async function ministeriosParaCriar(): Promise<MinisterioDoFiltro[]> {
  return (await chamar<MinisterioDoFiltro[] | null>("ministerios_para_informativo")) ?? [];
}

/**
 * Informativos publicados e fixados de um escopo (para avisar "já há 3 fixados" com a lista). Lê pela
 * visão: quem gere o escopo pode ler todos os publicados dele.
 */
export async function listarFixados(escopo: Escopo): Promise<{ id: string; titulo: string }[]> {
  const supabase = await criarClienteServidor();
  let consulta = supabase
    .from("informativos_leitura")
    .select("id, titulo")
    .eq("fixado", true)
    .eq("situacao_efetiva", "publicado");
  consulta = escopo.tipo === "geral" ? consulta.is("ministerio_id", null) : consulta.eq("ministerio_id", escopo.id);
  const { data, error } = await consulta.order("publicado_em", { ascending: false });
  if (error) {
    console.error("[informativos] falha ao listar fixados", error.message);
    throw new ErroConsultaInformativo();
  }
  return (data ?? []) as { id: string; titulo: string }[];
}

/** Quantos informativos publicados e fixados há no escopo (o limite de 3 é conferido no banco). */
export async function contarFixados(escopo: Escopo): Promise<number> {
  return (await listarFixados(escopo)).length;
}

/**
 * Bytes da imagem (JPEG) de um informativo, lidos com a sessão da pessoa: a RLS decide. `null` tanto
 * para "não existe" quanto para "não pode ler" (a rota responde 404 igual nos dois casos). O PostgREST
 * devolve `bytea` como texto hexadecimal (`\x...`), convertido aqui.
 */
export async function lerImagemInformativo(id: string, tipo: "miniatura" | "leitura"): Promise<Buffer | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("imagens_informativo").select(tipo).eq("informativo_id", id).maybeSingle();
  if (error) {
    if (error.code === "22P02") return null;
    console.error("[informativos] falha ao ler imagem", error.message);
    throw new ErroConsultaInformativo();
  }
  const hex = (data as Record<string, string> | null)?.[tipo];
  if (typeof hex !== "string" || !hex.startsWith("\\x")) return null;
  return Buffer.from(hex.slice(2), "hex");
}
