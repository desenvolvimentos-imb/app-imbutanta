// Regras puras das listas de pessoas (022). Rodam no aparelho, sobre a lista que a consulta já devolveu: nenhuma consulta nova.
// A busca e o filtro olham TODAS as pessoas; só depois a lista é cortada em "as primeiras N" (`paginar`).

/** Quantas pessoas a tabela ou a linha compacta mostram de início (e a cada "Mostrar mais"). */
export const PASSO_TABELA = 20;
/** O mesmo para as filas em cartão (pedidos, cadastros pendentes), cujo cartão é maior. */
export const PASSO_FILA = 10;

/** Minúsculas e sem acento, para "jose" achar "José". */
export const semAcento = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Pessoas cujo nome contém o termo. Termo vazio devolve todas. */
export function buscar<T extends { nome: string }>(pessoas: readonly T[], termo: string): T[] {
  const t = semAcento(termo.trim());
  if (!t) return [...pessoas];
  return pessoas.filter((p) => semAcento(p.nome).includes(t));
}

/** Aplica o critério do filtro ativo (null = "Todos"). */
export function filtrar<T>(pessoas: readonly T[], criterio: ((p: T) => boolean) | null): T[] {
  return criterio ? pessoas.filter(criterio) : [...pessoas];
}

/** As primeiras `quantidade` pessoas e quantas ficaram de fora. */
export function paginar<T>(pessoas: readonly T[], quantidade: number): { visiveis: T[]; restantes: number } {
  const visiveis = pessoas.slice(0, quantidade);
  return { visiveis, restantes: Math.max(0, pessoas.length - visiveis.length) };
}
