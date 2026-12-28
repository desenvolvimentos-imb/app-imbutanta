// Situação de um mês do Louvor (conferência): usada pelo cartão "Resultado do mês" na aba Escalas e pela tela do resultado.
// Falha ao ler o retrato NÃO derruba a tela: só some a situação (como sempre foi no painel antigo).
import { listarEscalasMinisterio } from "@/lib/escalas/consultas";
import { montarConferencia } from "@/lib/louvor/conferencia";
import { ErroDadosLouvor, lerDadosLouvor } from "@/lib/louvor/dados";
import { mesEmMontagem } from "@/lib/louvor/mes";
import type { SituacaoDoMes as Situacao } from "@/lib/louvor/tipos";

/** `mes` é o primeiro dia do mês a que a situação se refere (AAAA-MM-01). */
export type SituacaoDoMes = { mes: string; situacao: Situacao; vagasEmAberto: number };

const hojeEmSaoPaulo = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

export async function lerSituacaoDoMes(ministerioId: string, mes: string): Promise<SituacaoDoMes | null> {
  try {
    const retrato = await lerDadosLouvor(ministerioId, mes);
    if (!retrato) return null;
    const conferencia = montarConferencia(retrato.dados);
    return { mes, situacao: conferencia.situacao, vagasEmAberto: conferencia.vagasEmAberto.length };
  } catch (e) {
    if (e instanceof ErroDadosLouvor) return null;
    throw e;
  }
}

/** A situação do mês em que o líder está trabalhando (o que está em rascunho), e não do mês do calendário (036). */
export async function lerSituacaoDoMesEmMontagem(ministerioId: string): Promise<SituacaoDoMes | null> {
  const proximas = await listarEscalasMinisterio(ministerioId);
  return lerSituacaoDoMes(ministerioId, mesEmMontagem(hojeEmSaoPaulo(), proximas));
}
