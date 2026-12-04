// Estatística das medições da auditoria (feature 009).
//
// Regra central: uma medição de tempo varia de uma repetição para outra (máquina, rede, cache). Por
// isso cada valor é a MEDIANA de várias repetições, com a FAIXA (menor e maior) ao lado, e uma
// melhoria só é declarada quando a diferença entre as medianas é MAIOR que as duas faixas. Abaixo
// disso o relatório escreve "sem ganho medido" em vez de comemorar ruído. Funções puras, sem
// leitura de arquivo nem de rede, para poderem ser testadas sem nenhum serviço.

export type Faixa = { min: number; max: number };
export type Resumo = { valor: number; faixa: Faixa; repeticoes: number };
export type Veredito = "melhorou" | "piorou" | "sem ganho medido";

/** Tempo e bytes de tela só valem com pelo menos 5 repetições (contrato de medições, item 1). */
export const REPETICOES_MINIMAS = 5;

/** Mediana; com quantidade par, a média dos dois do meio. Não altera a lista recebida. */
export function mediana(valores: readonly number[]): number {
  if (valores.length === 0) throw new Error("mediana: nenhuma repetição para resumir");
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 === 1 ? ordenados[meio] : (ordenados[meio - 1] + ordenados[meio]) / 2;
}

export function faixaDe(valores: readonly number[]): Faixa {
  if (valores.length === 0) throw new Error("faixa: nenhuma repetição para resumir");
  return { min: Math.min(...valores), max: Math.max(...valores) };
}

export function resumir(valores: readonly number[]): Resumo {
  return { valor: mediana(valores), faixa: faixaDe(valores), repeticoes: valores.length };
}

/**
 * Contagens exatas (nº de chamadas ao banco, requisições) não variam com o relógio, então 1
 * repetição basta. Tempo e bytes precisam de {@link REPETICOES_MINIMAS}.
 */
export function repeticoesSuficientes(repeticoes: number, exata: boolean): boolean {
  return exata ? repeticoes >= 1 : repeticoes >= REPETICOES_MINIMAS;
}

export type Comparavel = { valor: number; faixa?: Faixa; exata?: boolean };

const largura = (f: Faixa) => f.max - f.min;

/**
 * "Menor é melhor" (tempo, bytes, chamadas). A diferença só conta se for MAIOR que a maior das duas
 * faixas: superar apenas a faixa mais estreita ainda deixa a dúvida de ser ruído. Contagem exata não
 * tem ruído, então qualquer diferença conta.
 */
export function veredito(antes: Comparavel, depois: Comparavel): Veredito {
  const diferenca = depois.valor - antes.valor;

  if (antes.exata || depois.exata) {
    if (!(antes.exata && depois.exata)) {
      throw new Error("veredito: uma medição é exata e a outra não; não são comparáveis");
    }
    if (diferenca === 0) return "sem ganho medido";
    return diferenca < 0 ? "melhorou" : "piorou";
  }

  if (!antes.faixa || !depois.faixa) {
    throw new Error("veredito: medição não exata sem faixa; sem faixa não dá para separar ganho de ruído");
  }
  const ruido = Math.max(largura(antes.faixa), largura(depois.faixa));
  if (Math.abs(diferenca) <= ruido) return "sem ganho medido";
  return diferenca < 0 ? "melhorou" : "piorou";
}

/** Variação em relação ao antes, em %, com uma casa (negativa = diminuiu). Antes zero → null. */
export function variacaoPercentual(antes: number, depois: number): number | null {
  if (antes === 0) return null;
  return Math.round(((depois - antes) / antes) * 1000) / 10;
}
