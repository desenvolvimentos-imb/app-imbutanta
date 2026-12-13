// Situação do mês atual do Louvor (conferência): usada pelo cartão "Resultado do mês" na aba Escalas e pela tela do resultado.
// Falha ao ler o retrato NÃO derruba a tela: só some a situação (como sempre foi no painel antigo).
import { montarConferencia } from "@/lib/louvor/conferencia";
import { ErroDadosLouvor, lerDadosLouvor } from "@/lib/louvor/dados";
import { primeiroDiaDoMes } from "@/lib/louvor/mes";
import type { SituacaoDoMes as Situacao } from "@/lib/louvor/tipos";

export type SituacaoDoMes = { situacao: Situacao; vagasEmAberto: number };

export async function lerSituacaoDoMes(ministerioId: string): Promise<SituacaoDoMes | null> {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  try {
    const retrato = await lerDadosLouvor(ministerioId, primeiroDiaDoMes(hoje));
    if (!retrato) return null;
    const conferencia = montarConferencia(retrato.dados);
    return { situacao: conferencia.situacao, vagasEmAberto: conferencia.vagasEmAberto.length };
  } catch (e) {
    if (e instanceof ErroDadosLouvor) return null;
    throw e;
  }
}
