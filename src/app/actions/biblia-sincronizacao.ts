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
