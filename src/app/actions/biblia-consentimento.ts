"use server";
// Grava a decisão de consentimento da Bíblia (feature 030, B-02, T065). Sempre sobre a pessoa logada (a RPC usa auth.uid()).
// A decisão vale com a trava `PERSISTENCIA_PESSOAL_LIBERADA` ligada (configuracao.ts, T066); sem aceite ativo nada é gravado.
import { VERSAO_ATUAL_DO_AVISO } from "@/lib/biblia/configuracao";
import { criarClienteServidor } from "@/lib/supabase/server";

export type ResultadoDaDecisao = { ok: true } | { ok: false; erro: string };

async function decidir(decisao: "aceito" | "recusado" | "retirado"): Promise<ResultadoDaDecisao> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("biblia_decidir_consentimento", { p_decisao: decisao, p_versao: VERSAO_ATUAL_DO_AVISO });
  return error ? { ok: false, erro: "Não foi possível registrar sua escolha. Tente de novo." } : { ok: true };
}

export async function aceitarConsentimentoBiblia(): Promise<ResultadoDaDecisao> {
  return decidir("aceito");
}
export async function recusarConsentimentoBiblia(): Promise<ResultadoDaDecisao> {
  return decidir("recusado");
}
export async function retirarConsentimentoBiblia(): Promise<ResultadoDaDecisao> {
  return decidir("retirado");
}

/**
 * Apaga marcações, posição e versão padrão da própria pessoa (RPC `biblia_limpar_meus_dados`, que troca a geração). Vale sempre, mesmo sem aceite
 * ou sem aceite. O banco exige entrada recente: sem ela devolvemos `precisa_entrar_de_novo` (a tela explica o que fazer).
 */
export async function apagarDadosDaBiblia(): Promise<{ ok: true } | { ok: false; erro: "precisa_entrar_de_novo" | "falha" }> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("biblia_limpar_meus_dados");
  if (!error) return { ok: true };
  return { ok: false, erro: error.message?.includes("entrada_antiga") ? "precisa_entrar_de_novo" : "falha" };
}
