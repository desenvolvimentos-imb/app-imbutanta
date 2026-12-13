// Comparação "antes × depois" das medições (feature 009). Duas garantias:
//  1. NUNCA junta medições de perfis diferentes (rede, CPU, dispositivo, massa): seria uma
//     comparação enganosa.
//  2. Todo número do relatório sai desta tabela, nunca de digitação.
import { variacaoPercentual, veredito, type Veredito } from "./estatistica";
import type { ArquivoMedicoes, Medicao } from "./medicao";
import { diferencasDePerfil } from "./perfil";

export class ErroPerfisDiferentes extends Error {
  constructor(public readonly diferencas: string[]) {
    super(`Perfis de medição diferentes, comparação recusada: ${diferencas.join("; ")}`);
    this.name = "ErroPerfisDiferentes";
  }
}

export type VereditoDaLinha = Veredito | "não repetida";

export type LinhaComparacao = {
  id: string;
  unidade: string;
  antes?: Medicao;
  depois?: Medicao;
  veredito: VereditoDaLinha;
  /** Só para "não repetida": de que lado a medição existe. */
  motivo?: string;
  variacaoPercentual: number | null;
};

export type ResultadoComparacao = { linhas: LinhaComparacao[]; alertas: string[] };

export function comparar(antes: ArquivoMedicoes, depois: ArquivoMedicoes): ResultadoComparacao {
  const { bloqueantes, alertas } = diferencasDePerfil(antes.perfil, depois.perfil);
  if (bloqueantes.length > 0) throw new ErroPerfisDiferentes(bloqueantes);

  const doDepois = new Map(depois.medicoes.map((m) => [m.id, m]));
  const vistos = new Set<string>();
  const linhas: LinhaComparacao[] = [];

  for (const a of antes.medicoes) {
    vistos.add(a.id);
    const d = doDepois.get(a.id);
    if (!d) {
      linhas.push({ id: a.id, unidade: a.unidade, antes: a, veredito: "não repetida", motivo: "só existe na linha de base", variacaoPercentual: null });
      continue;
    }
    if (a.unidade !== d.unidade) {
      throw new Error(`${a.id}: unidade mudou entre as medições (${a.unidade} → ${d.unidade}); não são comparáveis`);
    }
    linhas.push({
      id: a.id,
      unidade: a.unidade,
      antes: a,
      depois: d,
      veredito: veredito(a, d),
      variacaoPercentual: variacaoPercentual(a.valor, d.valor),
    });
  }

  for (const d of depois.medicoes) {
    if (vistos.has(d.id)) continue;
    linhas.push({ id: d.id, unidade: d.unidade, depois: d, veredito: "não repetida", motivo: "só existe na medição final", variacaoPercentual: null });
  }

  return { linhas, alertas };
}

const numero = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function celula(m: Medicao | undefined): string {
  if (!m) return "—";
  if (!m.faixa || m.exata) return numero(m.valor);
  return `${numero(m.valor)} (${numero(m.faixa.min)}–${numero(m.faixa.max)})`;
}

function variacao(v: number | null): string {
  if (v === null) return "—";
  return `${v > 0 ? "+" : ""}${numero(v)}%`;
}

const escapar = (texto: string) => texto.replace(/\|/g, "\\|");

/** Tabela Markdown pronta para colar no relatório. */
export function tabelaMarkdown(linhas: readonly LinhaComparacao[]): string {
  if (linhas.length === 0) return "_Nenhuma medição para comparar._";
  const corpo = linhas.map((l) => {
    const veredito = l.motivo ? `${l.veredito} (${l.motivo})` : l.veredito;
    return `| ${escapar(l.id)} | ${escapar(l.unidade)} | ${celula(l.antes)} | ${celula(l.depois)} | ${variacao(l.variacaoPercentual)} | ${escapar(veredito)} |`;
  });
  return ["| Medição | Unidade | Antes | Depois | Variação | Veredito |", "|---|---|---|---|---|---|", ...corpo].join("\n");
}

/**
 * Tabela de UM arquivo de medições (a linha de base do relatório). `prefixos` filtra pelo começo do `id`
 * (ex.: `tela.`); sem filtro, mostra tudo. A coluna "n" é o número de repetições (1 nas contagens exatas).
 */
export function tabelaDaBase(medicoes: readonly Medicao[], prefixos: readonly string[] = []): string {
  const escolhidas = medicoes.filter((m) => prefixos.length === 0 || prefixos.some((p) => m.id.startsWith(p)));
  if (escolhidas.length === 0) return "_Nenhuma medição para mostrar._";
  const corpo = escolhidas.map((m) => `| ${escapar(m.id)} | ${escapar(m.unidade)} | ${celula(m)} | ${m.repeticoes} | ${m.nota ? escapar(m.nota) : ""} |`);
  return ["| Medição | Unidade | Valor (faixa) | n | Nota |", "|---|---|---|---|---|", ...corpo].join("\n");
}
