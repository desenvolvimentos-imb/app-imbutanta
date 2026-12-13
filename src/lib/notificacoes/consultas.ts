// Leituras e ações de notificações feitas no servidor, com a sessão da pessoa (nunca a chave de serviço). A lista e a contagem leem `notificacoes` direto, sob a
// política de linha (cada pessoa só vê os próprios; os de ministério só se ainda participa). Abrir e marcar passam por funções do banco.
// Erros técnicos vão só para o log; quem chama recebe mensagem segura (feature 015, contracts/banco-rpc.md §2).
import { criarClienteServidor } from "@/lib/supabase/server";
import { condicaoDoCursor, decodificarCursor, proximoCursor, TAMANHO_DA_PAGINA } from "./cursor";
import type { Notificacao, Categoria } from "./tipos";

export type FiltroDeNotificacoes = "todos" | "nao_lidos";

export type PaginaDeNotificacoes = { notificacoes: Notificacao[]; proximoCursor: string | null };

const COLUNAS = "id, categoria, tipo, dados, link, criado_em, lido_em, resolvido_em";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Erro com mensagem segura. */
export class ErroDeNotificacoes extends Error {
  constructor() {
    super("Não foi possível carregar as notificações agora.");
    this.name = "ErroDeNotificacoes";
  }
}

/** Uma página (20) do mais recente ao mais antigo. "Não lidos" esconde também os resolvidos, como a contagem do sino. */
export async function listarNotificacoes(opcoes: { filtro?: FiltroDeNotificacoes; cursor?: string | null } = {}): Promise<PaginaDeNotificacoes> {
  const supabase = await criarClienteServidor();
  let consulta = supabase.from("notificacoes").select(COLUNAS).order("criado_em", { ascending: false }).order("id", { ascending: false });
  if (opcoes.filtro === "nao_lidos") consulta = consulta.is("lido_em", null).is("resolvido_em", null);
  const cursor = decodificarCursor(opcoes.cursor);
  if (cursor) consulta = consulta.or(condicaoDoCursor(cursor));
  // Pede um a mais para saber se há outra página sem uma segunda consulta.
  const { data, error } = await consulta.limit(TAMANHO_DA_PAGINA + 1);
  if (error) {
    console.error("[notificações] falha ao listar", error.message);
    throw new ErroDeNotificacoes();
  }
  const linhas = (data ?? []) as unknown as Notificacao[];
  const notificacoes = linhas.slice(0, TAMANHO_DA_PAGINA);
  const ultimo = notificacoes[notificacoes.length - 1];
  return { notificacoes, proximoCursor: linhas.length > TAMANHO_DA_PAGINA && ultimo ? proximoCursor(ultimo) : null };
}

/** Quantas notificações a pessoa ainda não leu e que não foram resolvidas (o número do sino). */
export async function contarNaoLidos(): Promise<number> {
  const supabase = await criarClienteServidor();
  const { count, error } = await supabase
    .from("notificacoes")
    .select("id", { count: "exact", head: true })
    .is("lido_em", null)
    .is("resolvido_em", null);
  if (error) {
    console.error("[notificações] falha ao contar não lidos", error.message);
    throw new ErroDeNotificacoes();
  }
  return count ?? 0;
}

/** Marca a notificação como lida e devolve a tela para onde ela leva; nulo se não existe, não é da pessoa ou não está mais visível. */
export async function abrirNotificacao(id: string): Promise<string | null> {
  if (!UUID.test(id)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("abrir_notificacao", { p_id: id });
  if (error) {
    console.error("[notificações] falha ao abrir", error.message);
    throw new ErroDeNotificacoes();
  }
  return (data as string | null) ?? null;
}

/** Marca como lidos todos as notificações que contam no sino. Devolve quantos foram marcados. */
export async function marcarTodosComoLidos(): Promise<number> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("marcar_todos_notificacoes_lidos");
  if (error) {
    console.error("[notificações] falha ao marcar todos", error.message);
    throw new ErroDeNotificacoes();
  }
  return (data as number | null) ?? 0;
}

export type LembreteDeEscala = "vespera" | "tres_dias" | "ambos";

/** Tudo da tela "Preferências de notificações". `aparelho` já vem desligado quando `app` está desligado (a notificação nem é criado). */
export type PreferenciasDeNotificacoes = {
  categorias: { categoria: Categoria; app: boolean; aparelho: boolean }[];
  lembrete_escala: LembreteDeEscala;
  tem_aparelho: boolean;
  convite: { recusado: boolean; dispensado_em: string | null };
};

/** Preferências da própria pessoa; as categorias que não cabem a ela (Gestão, para quem não decide) nem vêm. */
export async function lerPreferencias(): Promise<PreferenciasDeNotificacoes> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("ler_preferencias_notificacoes");
  if (error) {
    console.error("[notificações] falha ao ler preferências", error.message);
    throw new ErroDeNotificacoes();
  }
  return data as unknown as PreferenciasDeNotificacoes;
}

export type AparelhoDaPessoa = { id: string; nome: string; ativado_em: string; estado: "ativo" | "desativado" };

/** Os aparelhos da própria pessoa: só nome, data e situação (o endereço de envio e as chaves nunca saem do banco para a tela). */
export async function listarAparelhos(): Promise<AparelhoDaPessoa[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("listar_aparelhos_notificacao");
  if (error) {
    console.error("[notificações] falha ao listar aparelhos", error.message);
    throw new ErroDeNotificacoes();
  }
  return (data ?? []) as AparelhoDaPessoa[];
}
