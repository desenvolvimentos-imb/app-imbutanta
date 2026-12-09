// Percentuais dos relatórios (feature 020). O banco já devolve o número inteiro (ou nulo quando não há base); aqui só se decide como mostrar.
// Nunca "0%" no lugar de "sem base": divisão por zero vira `null`, e a tela diz "nada neste período".

/** Parte sobre total em percentual inteiro; `null` sem base (total zero ou ausente). */
export function percentual(parte: number, total: number): number | null {
  return total > 0 ? Math.round((100 * parte) / total) : null;
}

/** `78` → "78%"; `null` → "—" (sem base). */
export function formatarPercentual(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? "—" : `${valor}%`;
}
