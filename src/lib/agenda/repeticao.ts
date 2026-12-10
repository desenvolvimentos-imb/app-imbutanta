// Regras de repetição (feature 024). O BANCO decide (`datas_da_serie`); esta é a mesma conta para a PRÉVIA e o contador da tela, e um teste de
// integração (tests/integration/agenda-repeticao-espelho.test.ts) confere que as duas dão as mesmas datas.
import { MAX_OCORRENCIAS } from "./limites";
import type { Repeticao } from "./tipos";

type Partes = { a: number; m: number; d: number };

function partes(iso: string): Partes {
  const [a, m, d] = iso.split("-").map(Number);
  return { a, m, d };
}
function iso(a: number, m: number, d: number): string {
  return `${String(a).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
function diasNoMes(a: number, m: number): number {
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

/** Soma dias a uma data AAAA-MM-DD (sem fuso: só calendário). */
export function somarDias(data: string, dias: number): string {
  const { a, m, d } = partes(data);
  const t = new Date(Date.UTC(a, m - 1, d + dias));
  return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** Data AAAA-MM-DD existe no calendário? */
export function dataValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const { a, m, d } = partes(data);
  if (m < 1 || m > 12 || d < 1) return false;
  return d <= diasNoMes(a, m);
}

/** A data final mais distante aceita: um ano depois da primeira data (29/02 vira 28/02, como o `interval '1 year'` do banco). */
export function ateMaximo(inicio: string): string {
  const { a, m, d } = partes(inicio);
  return iso(a + 1, m, Math.min(d, diasNoMes(a + 1, m)));
}

/**
 * As datas da série. Mensal: âncora no dia da primeira data; em mês sem esse dia, cai no ÚLTIMO dia do mês. A conta parte sempre da âncora
 * (31/01 → 28/02 → 31/03), nunca do mês anterior, para o dia não "derivar" para 28.
 */
export function datasDaSerie(inicio: string, regra: Repeticao, ate: string | null): string[] {
  if (regra === "nao_repete" || !ate) return [inicio];
  const saida: string[] = [];
  if (regra === "semanal" || regra === "quinzenal") {
    const passo = regra === "semanal" ? 7 : 14;
    for (let atual = inicio; atual <= ate && saida.length < 1000; atual = somarDias(atual, passo)) saida.push(atual);
    return saida;
  }
  const { a, m, d } = partes(inicio);
  for (let k = 0; k < 1000; k++) {
    const total = m - 1 + k;
    const ano = a + Math.floor(total / 12);
    const mes = (total % 12) + 1;
    const data = iso(ano, mes, Math.min(d, diasNoMes(ano, mes)));
    if (data > ate) break;
    saida.push(data);
  }
  return saida;
}

export function contarOcorrencias(inicio: string, regra: Repeticao, ate: string | null): number {
  return datasDaSerie(inicio, regra, ate).length;
}

export function passaDoLimite(total: number): boolean {
  return total > MAX_OCORRENCIAS;
}

/** "Repete toda semana", "Repete a cada 2 semanas", "Repete todo mês no mesmo dia"; vazio se não repete. */
export function textoDaRegra(regra: Repeticao): string {
  if (regra === "semanal") return "Repete toda semana";
  if (regra === "quinzenal") return "Repete a cada 2 semanas";
  if (regra === "mensal") return "Repete todo mês no mesmo dia";
  return "";
}

/** O dia da âncora não existe em algum mês da série? (a tela avisa que cai no último dia do mês) */
export function temDiaAjustado(inicio: string, regra: Repeticao): boolean {
  return regra === "mensal" && partes(inicio).d > 28;
}
