// Leituras do progresso feitas no servidor (feature 017). Aqui NÃO há regra de acesso: o banco decide (RLS de `estudos` por baixo da visão
// `estudos_com_progresso`, e só a dona lê as conclusões). Colunas explícitas, nunca `select *`; nenhuma consulta lê blocos nem texto (RF-030).
import { criarClienteServidor } from "@/lib/supabase/server";
import type { EstudoLeitura } from "@/lib/estudos/consultas";
import { LIMITE_PADRAO } from "@/lib/estudos/validacao";

export class ErroConsultaProgresso extends Error {
  constructor() {
    super("Não foi possível carregar o seu progresso agora.");
    this.name = "ErroConsultaProgresso";
  }
}

export type ResumoDoProgresso = { total: number; concluidos: number };
export type EstudoComProgresso = EstudoLeitura & { concluido_em: string | null };
export type TotaisConclusao = { suficiente: false } | { suficiente: true; concluiram: number; com_acesso: number };

export const COLUNAS_PROGRESSO =
  "id, ministerio_id, ministerio_nome, titulo, resumo, situacao, publicado_em, editado_em, novo, capa_id, capa_alt, gerenciavel, concluido_em";

/** "X de Y": publicados que a pessoa pode ler e quantos concluiu. Falha vira `null` (o resumo some; a tela nunca cai por causa dele). */
export async function lerResumoProgresso(): Promise<ResumoDoProgresso | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("resumo_progresso");
  if (error || !data || typeof data !== "object") {
    if (error) console.error("[progresso] falha ao ler o resumo", error.message);
    return null;
  }
  const r = data as { total?: unknown; concluidos?: unknown };
  return { total: Number(r.total ?? 0), concluidos: Number(r.concluidos ?? 0) };
}

/** A data da conclusão da pessoa neste estudo, ou `null` se não concluiu. Só enxerga a própria (RLS). */
export async function lerConclusao(estudoId: string): Promise<string | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("conclusoes_estudo").select("concluido_em").eq("estudo_id", estudoId).maybeSingle();
  if (error) {
    console.error("[progresso] falha ao ler a conclusão", error.message);
    throw new ErroConsultaProgresso();
  }
  return (data?.concluido_em as string | undefined) ?? null;
}

export type PaginaMeuProgresso = { itens: EstudoComProgresso[]; temMais: boolean };

/**
 * "Meu progresso": primeiro os NÃO concluídos (do publicado mais recente ao mais antigo), depois os concluídos (do concluído mais
 * recentemente ao mais antigo). Uma consulta só: `concluido_em` nulo vem primeiro e, entre eles, vale a data de publicação.
 */
export async function listarMeuProgresso(limite: number = LIMITE_PADRAO): Promise<PaginaMeuProgresso> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("estudos_com_progresso")
    .select(COLUNAS_PROGRESSO)
    .eq("situacao", "publicado")
    .order("concluido_em", { ascending: false, nullsFirst: true })
    .order("publicado_em", { ascending: false })
    .order("id", { ascending: true })
    .limit(limite + 1);
  if (error) {
    console.error("[progresso] falha ao listar", error.message);
    throw new ErroConsultaProgresso();
  }
  const linhas = (data ?? []) as unknown as EstudoComProgresso[];
  return { itens: linhas.slice(0, limite), temMais: linhas.length > limite };
}

/** O estudo para "Continuar": o não concluído mais recente que a pessoa pode ler, ou `null`. Falha vira `null`. */
export async function lerContinuar(): Promise<{ id: string; titulo: string } | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("estudos_com_progresso")
    .select("id, titulo")
    .eq("situacao", "publicado")
    .is("concluido_em", null)
    .order("publicado_em", { ascending: false })
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("[progresso] falha ao ler o próximo estudo", error.message);
    return null;
  }
  return data ? { id: data.id as string, titulo: data.titulo as string } : null;
}

/** Totais para quem gerencia o estudo. Sem permissão ou falha: `null` (a tela de gestão não mostra o cartão). */
export async function lerTotaisConclusao(estudoId: string): Promise<TotaisConclusao | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("totais_conclusao_estudo", { p_estudo: estudoId });
  if (error || !data || typeof data !== "object") {
    if (error) console.error("[progresso] falha ao ler os totais", error.message);
    return null;
  }
  const r = data as { suficiente?: unknown; concluiram?: unknown; com_acesso?: unknown };
  if (r.suficiente !== true) return { suficiente: false };
  return { suficiente: true, concluiram: Number(r.concluiram ?? 0), com_acesso: Number(r.com_acesso ?? 0) };
}
