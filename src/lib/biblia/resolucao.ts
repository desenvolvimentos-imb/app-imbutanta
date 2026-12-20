// RESOLUÇÃO DE REFERÊNCIA POR VERSÃO (feature 030, FR-026): dado o pedido (livro e trechos) e uma versão, diz quais números
// existem e quais faltam. Nunca substitui um versículo ausente pelo vizinho nem renumera: a numeração é a de cada versão.
import type { Catalogo } from "./catalogo";
import type { ReferenciaPedida, Trecho } from "./validacao";

export type TrechoResolvido = {
  capitulo: number;
  inicio?: number;
  fim?: number;
  /** O capítulo existe nesta versão? Se não, `encontrados` e `ausentes` ficam vazios. */
  capituloExiste: boolean;
  /** Números pedidos que existem, em ordem (capítulo inteiro = todos os números do capítulo). */
  encontrados: number[];
  /** Números pedidos que NÃO existem nesta versão (só quando há início). */
  ausentes: number[];
};

export type ReferenciaResolvida = {
  pedido: ReferenciaPedida;
  versao: string;
  /** A versão existe no catálogo publicado? */
  versaoDisponivel: boolean;
  trechos: TrechoResolvido[];
  /** Há ao menos um número para mostrar nesta versão. */
  temAlgum: boolean;
  /** Nada falta: todos os trechos têm o que foi pedido. */
  completa: boolean;
};

function resolverTrecho(catalogo: Catalogo, versao: string, livro: string, t: Trecho): TrechoResolvido {
  const base = { capitulo: t.capitulo, ...(t.inicio !== undefined ? { inicio: t.inicio } : {}), ...(t.fim !== undefined ? { fim: t.fim } : {}) };
  const numeros = catalogo.numeros(versao, livro, t.capitulo);
  if (!numeros) return { ...base, capituloExiste: false, encontrados: [], ausentes: [] };
  if (t.inicio === undefined) return { ...base, capituloExiste: true, encontrados: [...numeros], ausentes: [] };
  const topo = t.fim ?? t.inicio;
  const presentes = new Set(numeros);
  const encontrados: number[] = [];
  const ausentes: number[] = [];
  for (let n = t.inicio; n <= topo; n++) (presentes.has(n) ? encontrados : ausentes).push(n);
  return { ...base, capituloExiste: true, encontrados, ausentes };
}

export function resolverReferencia(pedido: ReferenciaPedida, versao: string, catalogo: Catalogo): ReferenciaResolvida {
  const versaoDisponivel = catalogo.versoes.includes(versao);
  const trechos = pedido.trechos.map((t) => resolverTrecho(catalogo, versao, pedido.livro, t));
  const temAlgum = trechos.some((t) => t.encontrados.length > 0);
  const completa = versaoDisponivel && trechos.every((t) => t.capituloExiste && t.ausentes.length === 0);
  return { pedido, versao, versaoDisponivel, trechos, temAlgum, completa };
}

/** Versões publicadas em que a referência tem ao menos um número (a janela oferece trocar para elas). */
export function versoesComAlgum(pedido: ReferenciaPedida, catalogo: Catalogo): string[] {
  return catalogo.versoes.filter((v) => resolverReferencia(pedido, v, catalogo).temAlgum);
}
