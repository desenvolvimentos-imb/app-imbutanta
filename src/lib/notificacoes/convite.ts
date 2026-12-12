// Quando mostrar, na tela inicial, o convite para ativar notificações no aparelho (feature 015, RF-032). Puro: sem relógio nem rede.

/** Depois de "Agora não" o convite só volta passado um mês (30 dias). */
export const DIAS_ATE_O_CONVITE_VOLTAR = 30;

export type EstadoDoConvite = { temAparelho: boolean; recusado: boolean; dispensadoEm: string | null };

export function devoMostrarConvite(estado: EstadoDoConvite, agora: Date): boolean {
  if (estado.temAparelho || estado.recusado) return false;
  if (estado.dispensadoEm === null) return true;
  const quando = new Date(estado.dispensadoEm).getTime();
  // Data ilegível ou no futuro: na dúvida, não incomoda a pessoa.
  if (Number.isNaN(quando) || quando > agora.getTime()) return false;
  return agora.getTime() - quando >= DIAS_ATE_O_CONVITE_VOLTAR * 86_400_000;
}
