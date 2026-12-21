"use server";
// Ponte do aparelho com as RPCs pessoais da Bíblia (feature 030, T022/T066). O navegador do app não tem cliente de banco: tudo passa
// por aqui, sempre sobre a pessoa logada (as RPCs usam auth.uid(); nenhum id de pessoa viaja). Antes de qualquer RPC, o aceite é conferido
// (fail-closed, inclusive a trava `PERSISTENCIA_PESSOAL_LIBERADA`); o banco repete a recusa. Nada é registrado em log.
import { lerAceiteDoServidor } from "@/lib/biblia/aceite-servidor";
import { podePersistir } from "@/lib/biblia/configuracao";
import type { RespostaRpc } from "@/lib/biblia/sincronizacao";
import { criarClienteServidor } from "@/lib/supabase/server";

const SEM_ACEITE: RespostaRpc = { data: null, error: { message: "coleta_nao_liberada" } };

async function porta(): Promise<boolean> {
  return podePersistir(await lerAceiteDoServidor());
}

/**
 * Contexto pessoal para a janela de referência (T049): quem é a pessoa e qual a versão padrão dela, SÓ com aceite ativo; sem aceite, `null` (a janela
 * então não oferece "Usar como padrão" e a escolha de versão vale só enquanto ela está aberta). Só lê; não grava nada.
 */
export async function lerContextoPessoalDaBiblia(): Promise<{ pessoaId: string; versaoPadrao: string | null } | null> {
  if (!(await porta())) return null;
  const supabase = await criarClienteServidor();
  const { data: sessao } = await supabase.auth.getUser();
  if (!sessao.user) return null;
  const { data } = await supabase.rpc("biblia_ler_estado", { p_geracao: null, p_desde: 0, p_cursor: null });
  const estado = (data as { estado?: { versao_padrao?: string | null } | null } | null)?.estado;
  return { pessoaId: sessao.user.id, versaoPadrao: typeof estado?.versao_padrao === "string" ? estado.versao_padrao : null };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function lerEstadoDaBiblia(geracao: string | null, desde: number, cursor: unknown): Promise<RespostaRpc> {
  if (!(await porta())) return SEM_ACEITE;
  if ((geracao !== null && !UUID.test(geracao)) || !Number.isInteger(desde) || desde < 0) return { data: null, error: { message: "cursor_invalido" } };
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("biblia_ler_estado", { p_geracao: geracao, p_desde: desde, p_cursor: cursor ?? null });
  return { data, error: error ? { message: error.message } : null };
}

export async function aplicarOperacoesDaBiblia(geracao: string, operacoes: unknown[]): Promise<RespostaRpc> {
  if (!(await porta())) return SEM_ACEITE;
  if (!UUID.test(geracao) || !Array.isArray(operacoes)) return { data: null, error: { message: "lote_invalido" } };
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("biblia_aplicar_operacoes", { p_geracao: geracao, p_operacoes: operacoes });
  return { data, error: error ? { message: error.message } : null };
}
