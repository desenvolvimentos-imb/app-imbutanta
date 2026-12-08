// Uma "rodada" de envio de avisos ao aparelho (feature 015, contracts/envio-aparelho.md). SÓ SERVIDOR. Pede ao banco as entregas vencidas (cada uma é reservada UMA vez: duas
// execuções simultâneas nunca enviam o mesmo aviso), envia a notificação GENÉRICA a cada aparelho e tira da lista os que o serviço de entrega disse não existirem mais.
// Nada que identifique pessoa, aparelho ou conteúdo vai para o registro do servidor: só números e códigos de resposta.
import type { SupabaseClient } from "@supabase/supabase-js";
import { enviarParaAparelhos, montarNotificacao, type Aparelho, type Enviador } from "./enviar";
import type { TipoAviso } from "./tipos";

type LinhaReservada = { aviso_id: string; tipo: TipoAviso; aparelho_id: string; endpoint: string; chave_p256dh: string; chave_auth: string };

export type ResumoDoEnvio = { enviados: number; removidos: number };

export const LIMITE_DE_RODADAS = 5;
export const LIMITE_DE_TEMPO_MS = 20_000;
const TAMANHO_DO_LOTE = 50;

export async function executarEnvio(
  banco: SupabaseClient,
  enviador: Enviador,
  opcoes: { rodadas?: number; tempoMs?: number; agora?: () => number } = {},
): Promise<ResumoDoEnvio> {
  const agora = opcoes.agora ?? Date.now;
  const inicio = agora();
  const resumo: ResumoDoEnvio = { enviados: 0, removidos: 0 };
  const falhas: Record<string, number> = {};

  for (let rodada = 0; rodada < (opcoes.rodadas ?? LIMITE_DE_RODADAS) && agora() - inicio < (opcoes.tempoMs ?? LIMITE_DE_TEMPO_MS); rodada += 1) {
    const { data, error } = await banco.rpc("reservar_entregas_aviso", { p_limite: TAMANHO_DO_LOTE });
    if (error) {
      console.error("[avisos] falha ao reservar entregas", error.code ?? "erro");
      break;
    }
    const linhas = (data ?? []) as LinhaReservada[];
    if (linhas.length === 0) break;

    const porAviso = new Map<string, { tipo: TipoAviso; aparelhos: Aparelho[] }>();
    for (const l of linhas) {
      const grupo = porAviso.get(l.aviso_id) ?? { tipo: l.tipo, aparelhos: [] };
      grupo.aparelhos.push({ id: l.aparelho_id, endpoint: l.endpoint, chave_p256dh: l.chave_p256dh, chave_auth: l.chave_auth });
      porAviso.set(l.aviso_id, grupo);
    }

    const remover = new Set<string>();
    for (const [avisoId, grupo] of porAviso) {
      const r = await enviarParaAparelhos(grupo.aparelhos, montarNotificacao(grupo.tipo, avisoId), enviador);
      resumo.enviados += r.enviados;
      r.remover.forEach((id) => remover.add(id));
      r.falhas.forEach((codigo) => (falhas[codigo] = (falhas[codigo] ?? 0) + 1));
    }

    if (remover.size > 0) {
      const { data: removidos, error: erroRemocao } = await banco.rpc("remover_aparelhos_inalcancaveis", { p_ids: [...remover] });
      if (erroRemocao) console.error("[avisos] falha ao remover aparelhos", erroRemocao.code ?? "erro");
      else resumo.removidos += (removidos as number | null) ?? 0;
    }
  }

  if (Object.keys(falhas).length > 0) console.error("[avisos] falhas de entrega por código", JSON.stringify(falhas));
  return resumo;
}
