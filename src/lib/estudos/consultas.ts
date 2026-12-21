// Leituras de estudos feitas no servidor. Aqui NÃO há regra de acesso: quem pode ler o quê é decidido pelo banco
// (RLS da tabela `estudos`, por baixo da visão `estudos_leitura`, dos blocos e das imagens). Esta camada só chama
// e devolve tipos; se a regra mudar, muda no banco. Toda leitura é dinâmica (sem cache de página): publicar,
// arquivar e excluir valem na próxima abertura ou atualização da lista.
// Sempre COLUNAS EXPLÍCITAS (nunca `select *`): `criado_por` não é legível e os bytes das imagens não entram em lista.
import { criarClienteServidor } from "@/lib/supabase/server";
import { ErroConsultaAviso, listarMinisteriosDoFiltro as ministeriosDoFiltroAvisos } from "@/lib/avisos/consultas";
import { escaparCuringas, normalizarBusca } from "@/lib/estudos/busca";
import { LIMITE_PADRAO, type FiltroEscopoGestao, type FiltroLista, type SituacaoGestao } from "@/lib/estudos/validacao";

/** Erro com mensagem segura; o detalhe técnico vai só para o log do servidor. */
export class ErroConsultaEstudo extends Error {
  constructor() {
    super("Não foi possível carregar os estudos agora.");
    this.name = "ErroConsultaEstudo";
  }
}

export type SituacaoEstudo = "rascunho" | "publicado" | "arquivado";

/** Uma linha da visão `estudos_leitura` (o que os leitores enxergam; sem `criado_por`). */
export type EstudoLeitura = {
  id: string;
  ministerio_id: string | null;
  /** Nulo no estudo geral (da igreja). */
  ministerio_nome: string | null;
  titulo: string;
  resumo: string;
  situacao: SituacaoEstudo;
  publicado_em: string | null;
  editado_em: string | null;
  /** Publicado há 7 dias ou menos (em São Paulo). */
  novo: boolean;
  capa_id: string | null;
  capa_alt: string | null;
  /** Verdadeiro só para quem gerencia o escopo do estudo (a tela de gestão usa). */
  gerenciavel: boolean;
  /** Quando a PRÓPRIA pessoa concluiu o estudo (feature 017). Só vem das listas (visão `estudos_com_progresso`); ausente na leitura de um estudo. */
  concluido_em?: string | null;
};

const COLUNAS =
  "id, ministerio_id, ministerio_nome, titulo, resumo, situacao, publicado_em, editado_em, novo, capa_id, capa_alt, gerenciavel";

const COLUNAS_COM_PROGRESSO = `${COLUNAS}, concluido_em`;

export type PaginaDeEstudos = { itens: EstudoLeitura[]; temMais: boolean };

/**
 * Texto da busca no formato do `ilike` sobre `titulo_busca`: minúsculas e sem acento, com `%`, `_` e `\` valendo como
 * letras comuns. O PostgREST também trata `*` como curinga e não oferece escape para ele; aqui o `*` vira `_`
 * (qualquer um caractere, inclusive o próprio `*`), que é o mais próximo de "letra comum" que o PostgREST permite.
 */
export function padraoDeBusca(busca: string): string {
  const normalizada = normalizarBusca(busca);
  return `%${escaparCuringas(normalizada).replace(/\*/g, "_")}%`;
}

/**
 * Lista principal (`arquivados: false`: publicados que a pessoa pode ler) ou a seção "Arquivados" (`arquivados: true`),
 * do mais recente ao mais antigo. Pede um a mais que o limite para saber se há "Carregar mais".
 */
export async function listarEstudos(opcoes: {
  filtro?: FiltroLista;
  busca?: string;
  arquivados?: boolean;
  limite?: number;
  /** Feature 017: só os concluídos (`sim`), só os não concluídos (`nao`) ou todos. */
  conclusao?: "todos" | "nao" | "sim";
}): Promise<PaginaDeEstudos> {
  const { filtro = { tipo: "todos" }, busca = "", arquivados = false, limite = LIMITE_PADRAO, conclusao = "todos" } = opcoes;
  const supabase = await criarClienteServidor();
  // A visão `estudos_com_progresso` traz as mesmas colunas de `estudos_leitura` mais a conclusão da PRÓPRIA pessoa (sem blocos nem texto).
  let consulta = supabase.from("estudos_com_progresso").select(COLUNAS_COM_PROGRESSO).eq("situacao", arquivados ? "arquivado" : "publicado");
  if (conclusao === "sim") consulta = consulta.not("concluido_em", "is", null);
  if (conclusao === "nao") consulta = consulta.is("concluido_em", null);
  if (filtro.tipo === "igreja") consulta = consulta.is("ministerio_id", null);
  if (filtro.tipo === "ministerio") consulta = consulta.eq("ministerio_id", filtro.id);
  if (busca.trim()) consulta = consulta.ilike("titulo_busca", padraoDeBusca(busca));
  const { data, error } = await consulta
    .order("publicado_em", { ascending: false })
    .order("id", { ascending: true })
    .limit(limite + 1);
  if (error) {
    console.error("[estudos] falha ao listar", error.message);
    throw new ErroConsultaEstudo();
  }
  const linhas = (data ?? []) as unknown as EstudoLeitura[];
  return { itens: linhas.slice(0, limite), temMais: linhas.length > limite };
}

/** Um estudo, ou `null` se não existe OU a pessoa não pode ler (a tela é a mesma). */
export async function lerEstudo(id: string): Promise<EstudoLeitura | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("estudos_leitura").select(COLUNAS).eq("id", id).maybeSingle();
  if (error) {
    // Id mal formado também cai aqui: para a pessoa é "não encontrado", como qualquer outro.
    if (error.code === "22P02") return null;
    console.error("[estudos] falha ao ler", error.message);
    throw new ErroConsultaEstudo();
  }
  return (data as unknown as EstudoLeitura | null) ?? null;
}

export type BlocoDoEstudo =
  | { id: string; posicao: number; tipo: "texto"; texto: string; /** Anotações das referências bíblicas (JSON do banco; `lerAnotacoes` interpreta). */ referencias?: unknown }
  | { id: string; posicao: number; tipo: "video"; videoId: string; videoTitulo: string }
  | { id: string; posicao: number; tipo: "fotos" };

/** Os blocos de um estudo, na ordem. A RLS decide: sem permissão, lista vazia. */
export async function listarBlocos(estudoId: string): Promise<BlocoDoEstudo[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("blocos_estudo")
    .select("id, posicao, tipo, texto, video_id, video_titulo, referencias_biblicas")
    .eq("estudo_id", estudoId)
    .order("posicao", { ascending: true });
  if (error) {
    if (error.code === "22P02") return [];
    console.error("[estudos] falha ao listar blocos", error.message);
    throw new ErroConsultaEstudo();
  }
  return (data ?? []).map((b): BlocoDoEstudo => {
    if (b.tipo === "texto") return { id: b.id, posicao: b.posicao, tipo: "texto", texto: b.texto ?? "", referencias: b.referencias_biblicas };
    if (b.tipo === "video")
      return { id: b.id, posicao: b.posicao, tipo: "video", videoId: b.video_id ?? "", videoTitulo: b.video_titulo ?? "" };
    return { id: b.id, posicao: b.posicao, tipo: "fotos" };
  });
}

export type ImagemDoEstudo = {
  id: string;
  bloco_id: string | null;
  papel: "capa" | "foto" | "previa_video";
  posicao: number;
  descricao: string | null;
  legenda: string | null;
  largura: number;
  altura: number;
};

/** Os dados (nunca os bytes) das imagens de um estudo. A RLS decide: sem permissão, lista vazia. */
export async function listarImagens(estudoId: string): Promise<ImagemDoEstudo[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("imagens_estudo")
    .select("id, bloco_id, papel, posicao, descricao, legenda, largura, altura")
    .eq("estudo_id", estudoId)
    .order("posicao", { ascending: true });
  if (error) {
    if (error.code === "22P02") return [];
    console.error("[estudos] falha ao listar imagens", error.message);
    throw new ErroConsultaEstudo();
  }
  return (data ?? []) as ImagemDoEstudo[];
}

export type MinisterioDoFiltro = { id: string; nome: string };

/** Ministérios para os botões de filtro: os da pessoa e, para o administrador, todos os ativos (a mesma regra dos avisos). */
export async function listarMinisteriosDoFiltro(): Promise<MinisterioDoFiltro[]> {
  try {
    return await ministeriosDoFiltroAvisos();
  } catch (erro) {
    if (erro instanceof ErroConsultaAviso) throw new ErroConsultaEstudo();
    throw erro;
  }
}

/**
 * Ministérios para o filtro de "Arquivados": os que têm estudos arquivados que a pessoa pode ler, tirados dos próprios
 * itens (inclui ministérios desativados, que já não aparecem nos botões da lista principal).
 */
export async function listarMinisteriosDosArquivados(): Promise<MinisterioDoFiltro[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("estudos_leitura")
    .select("ministerio_id, ministerio_nome")
    .eq("situacao", "arquivado")
    .not("ministerio_id", "is", null);
  if (error) {
    console.error("[estudos] falha ao listar ministérios dos arquivados", error.message);
    throw new ErroConsultaEstudo();
  }
  const porId = new Map<string, string>();
  for (const l of (data ?? []) as { ministerio_id: string; ministerio_nome: string | null }[]) {
    if (l.ministerio_nome) porId.set(l.ministerio_id, l.ministerio_nome);
  }
  return [...porId].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/**
 * Bytes de uma imagem (capa, foto ou pré-visualização), pela função `ler_imagem_estudo`, **com a sessão da pessoa**
 * (a RLS decide). `null` para tudo que não seja uma imagem que ela pode ler (sem permissão, inexistente, outro
 * estudo, tamanho inválido ou foto sem miniatura). Usa `fetch` direto na API (e não o `supabase-js`) porque o
 * PostgREST só entrega os bytes crus com `Accept: application/octet-stream` e o `supabase-js` leria o corpo como
 * texto, estragando o binário (metade do tráfego do hexadecimal; spike T004).
 */
export async function lerImagemEstudo(
  estudoId: string,
  imagemId: string,
  tamanho: "leitura" | "miniatura",
): Promise<Buffer | null> {
  const supabase = await criarClienteServidor();
  const { data: sessao } = await supabase.auth.getSession();
  const token = sessao.session?.access_token;
  // Sem sessão não há o que ler (o proxy já manda o visitante para a entrada): mesmo "não encontrado".
  if (!token) return null;
  let resposta: Response;
  try {
    resposta = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/ler_imagem_estudo`, {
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
    console.error("[estudos] falha ao ler imagem", erro);
    throw new ErroConsultaEstudo();
  }
  if (resposta.status === 401 || resposta.status === 403) return null;
  if (!resposta.ok) {
    console.error("[estudos] falha ao ler imagem", resposta.status);
    throw new ErroConsultaEstudo();
  }
  const bytes = Buffer.from(await resposta.arrayBuffer());
  // Nulo do banco: corpo vazio (204 ou 200 vazio) ou o literal `null`.
  if (bytes.length === 0 || bytes.toString("utf8") === "null") return null;
  return bytes;
}

export type MinisterioParaEstudo = { id: string; nome: string };

/** Ministérios ATIVOS onde a pessoa pode criar estudo (administrador: todos os ativos): as opções de escopo. */
export async function listarMinisteriosParaEstudo(): Promise<MinisterioParaEstudo[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("ministerios_para_estudo");
  if (error) {
    console.error("[estudos] falha ao listar escopos", error.message);
    throw new ErroConsultaEstudo();
  }
  return (data ?? []) as MinisterioParaEstudo[];
}

export type EstudoParaGestao = {
  estudo: EstudoLeitura;
  blocos: BlocoDoEstudo[];
  imagens: ImagemDoEstudo[];
};

/**
 * O estudo inteiro para EDITAR, em qualquer estado (rascunho, publicado ou arquivado). Lido com a sessão: a RLS decide.
 * `null` se não existe, se a pessoa não pode ler ou se ela não gerencia o escopo (quem só lê não edita).
 */
export async function lerEstudoParaGestao(id: string): Promise<EstudoParaGestao | null> {
  const estudo = await lerEstudo(id);
  if (!estudo || !estudo.gerenciavel) return null;
  const [blocos, imagens] = await Promise.all([listarBlocos(id), listarImagens(id)]);
  return { estudo, blocos, imagens };
}

/**
 * A lista da tela "Gerenciar estudos": só o que a pessoa GERE (`gerenciavel = true`), em qualquer estado, com os filtros
 * de escopo e de situação combináveis. Do mais recente (publicação, ou o que for) ao mais antigo; pede um a mais para
 * saber se há "Carregar mais". O banco decide o que é gerenciável: administrador, tudo; líder, os dos seus ministérios.
 */
export async function listarEstudosGestao(opcoes: {
  escopo?: FiltroEscopoGestao;
  situacao?: SituacaoGestao | null;
  limite?: number;
}): Promise<PaginaDeEstudos> {
  const { escopo = { tipo: "todos" }, situacao = null, limite = LIMITE_PADRAO } = opcoes;
  const supabase = await criarClienteServidor();
  let consulta = supabase.from("estudos_leitura").select(COLUNAS).eq("gerenciavel", true);
  if (escopo.tipo === "geral") consulta = consulta.is("ministerio_id", null);
  if (escopo.tipo === "ministerio") consulta = consulta.eq("ministerio_id", escopo.id);
  if (situacao) consulta = consulta.eq("situacao", situacao);
  const { data, error } = await consulta
    .order("publicado_em", { ascending: false, nullsFirst: true })
    .order("id", { ascending: true })
    .limit(limite + 1);
  if (error) {
    console.error("[estudos] falha ao listar a gestão", error.message);
    throw new ErroConsultaEstudo();
  }
  const linhas = (data ?? []) as unknown as EstudoLeitura[];
  return { itens: linhas.slice(0, limite), temMais: linhas.length > limite };
}
