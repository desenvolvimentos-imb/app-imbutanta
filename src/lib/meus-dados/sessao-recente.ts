// "Entrada recente": a pessoa entrou há poucos minutos (research.md D7). O token traz `amr`, uma lista com o carimbo (em segundos) de quando cada
// método de entrada foi usado; o carimbo não muda quando o token é renovado. A regra de verdade é do BANCO (`registrar_download_meus_dados`); aqui só se
// decide, ANTES de gerar a cópia, se a pessoa precisa confirmar de novo e por qual meio.
import { criarClienteServidor } from "@/lib/supabase/server";

export const ENTRADA_RECENTE_SEGUNDOS = 10 * 60;

export type MetodoEntrada = "password" | "oauth";
export type SituacaoEntrada = { recente: boolean; metodo: MetodoEntrada };

type Amr = { method?: string; timestamp?: number } | undefined;

/** Pura: decide a partir da lista `amr` do token. `agoraS` em segundos. */
export function avaliarEntrada(amr: Amr[] | undefined, agoraS: number): SituacaoEntrada {
  const validos = (Array.isArray(amr) ? amr : []).filter((a): a is { method?: string; timestamp: number } => typeof a?.timestamp === "number");
  const maisNovo = validos.sort((a, b) => b.timestamp - a.timestamp)[0];
  const recente = maisNovo !== undefined && agoraS - maisNovo.timestamp <= ENTRADA_RECENTE_SEGUNDOS;
  // Qualquer método que não seja senha (oauth, magic link…) é tratado como Google: é o único outro meio de acesso do app.
  const metodo: MetodoEntrada = maisNovo?.method === "password" || maisNovo === undefined ? "password" : "oauth";
  return { recente, metodo };
}

/** Lê os claims VERIFICADOS (assinatura conferida) da sessão atual. */
export async function lerSituacaoEntrada(): Promise<SituacaoEntrada> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const amr = data?.claims?.amr as Amr[] | undefined;
  return avaliarEntrada(amr, Math.floor(Date.now() / 1000));
}
