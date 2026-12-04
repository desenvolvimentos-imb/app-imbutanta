// Leitura do plano de consulta do Postgres (`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`) e das contagens da
// transação (feature 009; contrato de medições, item 3). Só lógica pura: quem fala com o banco é o
// `explicar-consultas.ts`.

export type NoDePlano = {
  "Node Type": string;
  "Relation Name"?: string;
  "Actual Rows"?: number;
  "Actual Loops"?: number;
  "Rows Removed by Filter"?: number;
  "Rows Removed by Index Recheck"?: number;
  Plans?: NoDePlano[];
};

export type PlanoExplicado = { Plan: NoDePlano; "Planning Time": number; "Execution Time": number };

/** Nós que de fato leem linhas de uma tabela. O `Bitmap Index Scan` fica de fora: quem lê as linhas é o `Bitmap Heap Scan`. */
const LEITURAS = new Set(["Seq Scan", "Index Scan", "Index Only Scan", "Bitmap Heap Scan", "Tid Scan", "Tid Range Scan"]);

export type ResumoDoPlano = {
  /** Tempo de execução (ms), sem o de planejamento. */
  tempoMs: number;
  planejamentoMs: number;
  /** Linhas examinadas nas leituras de tabela: as devolvidas mais as descartadas por filtro, vezes as voltas do nó. */
  linhasLidas: number;
  /** Leituras completas de tabela (`Seq Scan`) que o plano contém, uma entrada por nó. */
  varreduras: string[];
};

function percorrer(no: NoDePlano, visitar: (n: NoDePlano) => void): void {
  visitar(no);
  for (const filho of no.Plans ?? []) percorrer(filho, visitar);
}

/** Resume a saída do `EXPLAIN (FORMAT JSON)`: um vetor com um único elemento. */
export function resumirPlano(saida: unknown): ResumoDoPlano {
  const plano = (Array.isArray(saida) ? saida[0] : saida) as PlanoExplicado | undefined;
  if (!plano?.Plan || typeof plano["Execution Time"] !== "number") {
    throw new Error("Plano de consulta inesperado: faltam `Plan` ou `Execution Time` (o EXPLAIN precisa ser ANALYZE).");
  }
  let linhasLidas = 0;
  const varreduras: string[] = [];
  percorrer(plano.Plan, (no) => {
    if (!LEITURAS.has(no["Node Type"])) return;
    const voltas = no["Actual Loops"] ?? 1;
    const lidas = (no["Actual Rows"] ?? 0) + (no["Rows Removed by Filter"] ?? 0) + (no["Rows Removed by Index Recheck"] ?? 0);
    linhasLidas += lidas * voltas;
    if (no["Node Type"] === "Seq Scan") varreduras.push(no["Relation Name"] ?? "?");
  });
  return { tempoMs: plano["Execution Time"], planejamentoMs: plano["Planning Time"] ?? 0, linhasLidas, varreduras };
}

/** Os blocos que o `explicar-consultas.ts` separa com linhas `@@NOME`: o que vem antes do primeiro marcador é descartado. */
export function separarBlocos(saida: string): { nome: string; texto: string }[] {
  const blocos: { nome: string; texto: string[] }[] = [];
  for (const linha of saida.split("\n")) {
    const marcador = /^@@([A-Z]+)$/.exec(linha);
    if (marcador) blocos.push({ nome: marcador[1], texto: [] });
    else blocos.at(-1)?.texto.push(linha);
  }
  return blocos.map((b) => ({ nome: b.nome, texto: b.texto.join("\n").trim() }));
}

export type ContagemDeTabela = { tabela: string; varreduras: number; linhasDasVarreduras: number; porIndice: number; linhasPorIndice: number };
export type ContagemDeFuncao = { funcao: string; chamadas: number };

/** Linhas `nome|n|n|n|n` (saída `-At` do psql) das visões `pg_stat_xact_user_tables`. */
export function lerContagemDeTabelas(texto: string): ContagemDeTabela[] {
  return texto
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => {
      const [tabela, seq, seqLinhas, idx, idxLinhas] = l.split("|");
      return { tabela, varreduras: Number(seq), linhasDasVarreduras: Number(seqLinhas), porIndice: Number(idx), linhasPorIndice: Number(idxLinhas) };
    });
}

/** Linhas `nome|chamadas` da visão `pg_stat_xact_user_functions`. */
export function lerContagemDeFuncoes(texto: string): ContagemDeFuncao[] {
  return texto
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => {
      const [funcao, chamadas] = l.split("|");
      return { funcao, chamadas: Number(chamadas) };
    });
}

export const somaDeChamadas = (funcoes: readonly ContagemDeFuncao[]): number => funcoes.reduce((total, f) => total + f.chamadas, 0);
