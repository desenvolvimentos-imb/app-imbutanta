// Leituras da Agenda feitas no servidor (feature 024). Aqui NÃO há regra de acesso: quem vê o quê é decidido pelo banco
// (RLS por baixo da visão `agenda_leitura` e funções `security definer`). Evento proibido e evento inexistente voltam IGUAIS (nulo/vazio).
// Sempre COLUNAS EXPLÍCITAS; leitura dinâmica (sem cache de página).
import { criarClienteServidor } from "@/lib/supabase/server";
import { DIAS_CARTAO_INICIO, ITENS_CARTAO_INICIO } from "./limites";
import { hojeEmBrasilia } from "./formatar";
import { somarDias } from "./repeticao";
import type { EmojiReacao, Ocorrencia, RespostaPresenca } from "./tipos";

export class ErroConsultaAgenda extends Error {
  constructor() {
    super("Não foi possível carregar a agenda agora.");
    this.name = "ErroConsultaAgenda";
  }
}

const COLUNAS =
  "ocorrencia_id, evento_id, titulo, tipo, ministerio_id, ministerio_nome, local, link, descricao, data, hora_inicio, hora_fim, dia_inteiro, cancelada, repeticao, repete_ate, so_lideranca, permite_reacoes, pede_presenca, editado_em, versao";

function falhou(onde: string, mensagem: string): never {
  console.error(`[agenda] falha em ${onde}`, mensagem);
  throw new ErroConsultaAgenda();
}

/** Ocorrências de um intervalo de datas (inclusive), em ordem de data e horário. */
async function listarIntervalo(de: string, ate: string, limite?: number): Promise<Ocorrencia[]> {
  const supabase = await criarClienteServidor();
  let q = supabase
    .from("agenda_leitura")
    .select(COLUNAS)
    .gte("data", de)
    .lte("data", ate)
    .order("data", { ascending: true })
    .order("dia_inteiro", { ascending: false })
    .order("hora_inicio", { ascending: true, nullsFirst: true })
    .order("titulo", { ascending: true });
  if (limite) q = q.limit(limite);
  const { data, error } = await q;
  if (error) falhou("listar", error.message);
  return (data ?? []) as Ocorrencia[];
}

export const listarJanela = (de: string, ate: string) => listarIntervalo(de, ate);
/** Uma grade do mês traz também os dias de fora do mês: o chamador passa a faixa de `faixaDaGrade`. */
export const listarMes = (de: string, ate: string) => listarIntervalo(de, ate);

/** Cartão da tela inicial: as próximas ocorrências (não canceladas) dos próximos 14 dias. */
export async function proximosEventos(hoje: string): Promise<Ocorrencia[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("agenda_leitura")
    .select(COLUNAS)
    .gte("data", hoje)
    .lte("data", somarDias(hoje, DIAS_CARTAO_INICIO - 1))
    .eq("cancelada", false)
    .order("data", { ascending: true })
    .order("hora_inicio", { ascending: true, nullsFirst: true })
    .limit(ITENS_CARTAO_INICIO);
  if (error) falhou("próximos", error.message);
  return (data ?? []) as Ocorrencia[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Nulo quando não existe OU a pessoa não pode ver (a mesma resposta). */
export async function buscarOcorrencia(id: string): Promise<Ocorrencia | null> {
  if (!UUID.test(id)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("agenda_leitura").select(COLUNAS).eq("ocorrencia_id", id).maybeSingle();
  if (error) falhou("buscar", error.message);
  return (data as Ocorrencia | null) ?? null;
}

export type TotalDeReacao = { emoji: EmojiReacao; total: number; minha: boolean; nomes: string[] };
export type TotalDePresenca = { resposta: RespostaPresenca; total: number; minha: boolean; nomes: string[] };

export async function totaisDeReacoes(ocorrenciaId: string): Promise<TotalDeReacao[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("reacoes_da_ocorrencia", { p_ocorrencia: ocorrenciaId });
  if (error) falhou("reações", error.message);
  return ((data ?? []) as TotalDeReacao[]).map((r) => ({ ...r, nomes: r.nomes ?? [] }));
}

export async function totaisDePresenca(ocorrenciaId: string): Promise<TotalDePresenca[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("presencas_da_ocorrencia", { p_ocorrencia: ocorrenciaId });
  if (error) falhou("presenças", error.message);
  return ((data ?? []) as TotalDePresenca[]).map((r) => ({ ...r, nomes: r.nomes ?? [] }));
}

export type MinisterioDaAgenda = { id: string; nome: string };

/** Ids dos ministérios em que a pessoa participa (filtro "Meus ministérios"). */
export async function meusMinisterios(): Promise<Set<string>> {
  const supabase = await criarClienteServidor();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return new Set();
  const { data, error } = await supabase.from("participacoes_ministerio").select("ministerio_id").eq("perfil_id", u.user.id);
  if (error) falhou("ministérios da pessoa", error.message);
  return new Set((data ?? []).map((p) => p.ministerio_id as string));
}

/** Ministérios que aparecem no filtro (todos os ativos: o filtro só estreita o que a pessoa já vê). */
export async function ministeriosDoFiltro(): Promise<MinisterioDaAgenda[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("ministerios").select("id, nome").eq("ativo", true).order("nome");
  if (error) falhou("ministérios", error.message);
  return (data ?? []) as MinisterioDaAgenda[];
}

/** Ministérios em que a pessoa pode criar evento: todos (administrador) ou só os que lidera. */
export async function ministeriosGerenciaveis(): Promise<{ ministerios: MinisterioDaAgenda[]; igrejaToda: boolean }> {
  const supabase = await criarClienteServidor();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { ministerios: [], igrejaToda: false };
  const { data: perfil } = await supabase.from("perfis").select("papel").eq("id", u.user.id).maybeSingle();
  if (perfil?.papel === "administrador") return { ministerios: await ministeriosDoFiltro(), igrejaToda: true };
  const { data, error } = await supabase
    .from("participacoes_ministerio")
    .select("ministerios!inner(id, nome, ativo)")
    .eq("perfil_id", u.user.id)
    .eq("papel", "lider");
  if (error) falhou("ministérios que lidera", error.message);
  const lista = (data ?? [])
    .flatMap((p) => (Array.isArray(p.ministerios) ? p.ministerios : [p.ministerios]))
    .filter((m): m is { id: string; nome: string; ativo: boolean } => !!m && m.ativo)
    .map(({ id, nome }) => ({ id, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return { ministerios: lista, igrejaToda: false };
}

export type ItemDaGestao = Ocorrencia & { gerenciavel: boolean };

/** Eventos do escopo da pessoa (a RLS já restringe o que lê; a escrita é barrada pelo banco). Uma linha por evento: a próxima ocorrência. */
export async function listarGerenciaveis(opcoes: { busca?: string; ministerio?: string }): Promise<Ocorrencia[]> {
  const supabase = await criarClienteServidor();
  let q = supabase.from("agenda_leitura").select(COLUNAS).order("data", { ascending: true }).limit(500);
  if (opcoes.ministerio === "igreja") q = q.is("ministerio_id", null);
  else if (opcoes.ministerio && UUID.test(opcoes.ministerio)) q = q.eq("ministerio_id", opcoes.ministerio);
  const termo = (opcoes.busca ?? "").trim().slice(0, 80).replace(/[%_\\,()]/g, " ");
  if (termo) q = q.ilike("titulo", `%${termo}%`);
  const { data, error } = await q;
  if (error) falhou("gerenciar", error.message);
  // Escopo de gestão: o administrador gerencia tudo; o líder, só os eventos dos ministérios que lidera ("Igreja toda" fica com a administração).
  const { ministerios, igrejaToda } = await ministeriosGerenciaveis();
  const meus = new Set(ministerios.map((m) => m.id));
  const vistos = new Map<string, Ocorrencia>();
  const hoje = hojeEmBrasilia();
  for (const o of ((data ?? []) as Ocorrencia[]).filter((x) => igrejaToda || (x.ministerio_id !== null && meus.has(x.ministerio_id)))) {
    const atual = vistos.get(o.evento_id);
    // Prefere a próxima ocorrência futura; se o evento já acabou, a última.
    if (!atual) vistos.set(o.evento_id, o);
    else if (atual.data < hoje && o.data >= hoje) vistos.set(o.evento_id, o);
    else if (atual.data < hoje && o.data < hoje && o.data > atual.data) vistos.set(o.evento_id, o);
  }
  return [...vistos.values()].sort((a, b) => a.data.localeCompare(b.data) || a.titulo.localeCompare(b.titulo, "pt-BR"));
}

/** Se a pessoa gerencia eventos deste ministério (nulo = "Igreja toda"). Só para decidir o que MOSTRAR: o banco confere de novo ao gravar. */
export async function podeGerirEvento(ministerioId: string | null): Promise<boolean> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("pode_gerir_evento", { p_ministerio: ministerioId });
  if (error) return false;
  return data === true;
}

/** A primeira ocorrência de um evento (para abrir a edição quando não se veio de uma ocorrência). Nulo se não existe ou não é visível. */
export async function primeiraOcorrenciaDoEvento(eventoId: string): Promise<Ocorrencia | null> {
  if (!UUID.test(eventoId)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("agenda_leitura").select(COLUNAS).eq("evento_id", eventoId).order("data", { ascending: true }).limit(1).maybeSingle();
  if (error) falhou("evento", error.message);
  return (data as Ocorrencia | null) ?? null;
}
