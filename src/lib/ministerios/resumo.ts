// Resumo de quem faz parte de um ministério, para o cartão de "Meus ministérios" (022): o cartão mostra só a quantidade e os
// primeiros líderes, então não cresce com o número de pessoas.

const NOMES_VISIVEIS = 2;

/** "Ana", "Ana e Bia", "Ana, Bia e mais 3". Sem líderes, texto vazio. */
export function resumirLideres(nomes: readonly string[]): string {
  if (nomes.length === 0) return "";
  if (nomes.length === 1) return nomes[0];
  if (nomes.length === NOMES_VISIVEIS) return `${nomes[0]} e ${nomes[1]}`;
  return `${nomes.slice(0, NOMES_VISIVEIS).join(", ")} e mais ${nomes.length - NOMES_VISIVEIS}`;
}

export const textoQuantidade = (n: number) => (n === 1 ? "1 pessoa" : `${n} pessoas`);
