// Leituras e ações de avisos feitas no servidor, com a sessão da pessoa (nunca a chave de serviço). A lista e a contagem leem `avisos` direto, sob a
// política de linha (cada pessoa só vê os próprios; os de ministério só se ainda participa). Abrir e marcar passam por funções do banco.
// Erros técnicos vão só para o log; quem chama recebe mensagem segura (feature 015, contracts/banco-rpc.md §2).
import { criarClienteServidor } from "@/lib/supabase/server";
import { condicaoDoCursor, decodificarCursor, proximoCursor, TAMANHO_DA_PAGINA } from "./cursor";
import type { Aviso, Categoria } from "./tipos";

export type FiltroDeAvisos = "todos" | "nao_lidos";

export type PaginaDeAvisos = { avisos: Aviso[]; proximoCursor: string | null };

const COLUNAS = "id, categoria, tipo, dados, link, criado_em, lido_em, resolvido_em";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Erro com mensagem segura. */
export class ErroDeAvisos extends Error {
  constructor() {
    super("Não foi possível carregar os avisos agora.");
    this.name = "ErroDeAvisos";
  }
}

/** Uma página (20) do mais recente ao mais antigo. "Não lidos" esconde também os resolvidos, como a contagem do sino. */
export async function listarAvisos(opcoes: { filtro?: FiltroDeAvisos; cursor?: string | null } = {}): Promise<PaginaDeAvisos> {
  const supabase = await criarClienteServidor();
  let consulta = supabase.from("avisos").select(COLUNAS).order("criado_em", { ascending: false }).order("id", { ascending: false });
  if (opcoes.filtro === "nao_lidos") consulta = consulta.is("lido_em", null).is("resolvido_em", null);
  const cursor = decodificarCursor(opcoes.cursor);
  if (cursor) consulta = consulta.or(condicaoDoCursor(cursor));
  // Pede um a mais para saber se há outra página sem uma segunda consulta.
  const { data, error } = await consulta.limit(TAMANHO_DA_PAGINA + 1);
  if (error) {
    console.error("[avisos] falha ao listar", error.message);
    throw new ErroDeAvisos();
  }
  const linhas = (data ?? []) as unknown as Aviso[];
  const avisos = linhas.slice(0, TAMANHO_DA_PAGINA);
  const ultimo = avisos[avisos.length - 1];
  return { avisos, proximoCursor: linhas.length > TAMANHO_DA_PAGINA && ultimo ? proximoCursor(ultimo) : null };
}

/** Quantos avisos a pessoa ainda não leu e que não foram resolvidos (o número do sino). */
export async function contarNaoLidos(): Promise<number> {
  const supabase = await criarClienteServidor();
  const { count, error } = await supabase
    .from("avisos")
    .select("id", { count: "exact", head: true })
    .is("lido_em", null)
    .is("resolvido_em", null);
  if (error) {
    console.error("[avisos] falha ao contar não lidos", error.message);
    throw new ErroDeAvisos();
  }
  return count ?? 0;
}

/** Marca o aviso como lido e devolve a tela para onde ele leva; nulo se não existe, não é da pessoa ou não está mais visível. */
export async function abrirAviso(id: string): Promise<string | null> {
  if (!UUID.test(id)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("abrir_aviso", { p_id: id });
  if (error) {
    console.error("[avisos] falha ao abrir", error.message);
    throw new ErroDeAvisos();
  }
  return (data as string | null) ?? null;
}

/** Marca como lidos todos os avisos que contam no sino. Devolve quantos foram marcados. */
export async function marcarTodosComoLidos(): Promise<number> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("marcar_todos_avisos_lidos");
  if (error) {
    console.error("[avisos] falha ao marcar todos", error.message);
    throw new ErroDeAvisos();
  }
  return (data as number | null) ?? 0;
}

export type LembreteDeEscala = "vespera" | "tres_dias" | "ambos";

/** Tudo da tela "Preferências de avisos". `aparelho` já vem desligado quando `app` está desligado (o aviso nem é criado). */
export type PreferenciasDeAvisos = {
  categorias: { categoria: Categoria; app: boolean; aparelho: boolean }[];
  lembrete_escala: LembreteDeEscala;
  tem_aparelho: boolean;
  convite: { recusado: boolean; dispensado_em: string | null };
};

/** Preferências da própria pessoa; as categorias que não cabem a ela (Gestão, para quem não decide) nem vêm. */
export async function lerPreferencias(): Promise<PreferenciasDeAvisos> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("ler_preferencias_avisos");
  if (error) {
    console.error("[avisos] falha ao ler preferências", error.message);
    throw new ErroDeAvisos();
  }
  return data as unknown as PreferenciasDeAvisos;
}

export type AparelhoDaPessoa = { id: string; nome: string; ativado_em: string; estado: "ativo" | "desativado" };

/** Os aparelhos da própria pessoa: só nome, data e situação (o endereço de envio e as chaves nunca saem do banco para a tela). */
export async function listarAparelhos(): Promise<AparelhoDaPessoa[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("listar_aparelhos_aviso");
  if (error) {
    console.error("[avisos] falha ao listar aparelhos", error.message);
    throw new ErroDeAvisos();
  }
  return (data ?? []) as AparelhoDaPessoa[];
}
