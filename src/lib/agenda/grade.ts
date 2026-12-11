// Grade do mês e navegação por teclado (feature 024, RF-007 e RF-043). Lógica pura: a tela só desenha o que sai daqui.
import { TITULOS_POR_DIA } from "./limites";
import { somarDias } from "./repeticao";

export type Celula<T> = { data: string; dia: number; foraDoMes: boolean; hoje: boolean; itens: T[]; visiveis: T[]; maisN: number };

function diaDaSemana(data: string): number {
  const [a, m, d] = data.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}
function diasNoMes(a: number, m: number) {
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

/** Seis semanas (domingo a sábado) que cobrem o mês `AAAA-MM`. `itens` precisam ter `data`. */
export function montarGrade<T extends { data: string }>(mes: string, itens: T[], hoje: string, maxVisiveis = TITULOS_POR_DIA): Celula<T>[][] {
  const primeiro = `${mes}-01`;
  const inicio = somarDias(primeiro, -diaDaSemana(primeiro));
  const porDia = new Map<string, T[]>();
  for (const i of itens) porDia.set(i.data, [...(porDia.get(i.data) ?? []), i]);
  const semanas: Celula<T>[][] = [];
  for (let s = 0; s < 6; s++) {
    const semana: Celula<T>[] = [];
    for (let d = 0; d < 7; d++) {
      const data = somarDias(inicio, s * 7 + d);
      const doDia = porDia.get(data) ?? [];
      semana.push({
        data,
        dia: Number(data.slice(8, 10)),
        foraDoMes: data.slice(0, 7) !== mes,
        hoje: data === hoje,
        itens: doDia,
        visiveis: doDia.slice(0, maxVisiveis),
        maisN: Math.max(0, doDia.length - maxVisiveis),
      });
    }
    semanas.push(semana);
  }
  return semanas;
}

export type TeclaDaGrade = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" | "Home" | "End" | "PageUp" | "PageDown";

/** Para onde o foco vai. Setas: um dia ou uma semana; Home/End: domingo/sábado da semana; PageUp/PageDown: o mesmo dia do mês anterior/seguinte. */
export function moverFoco(data: string, tecla: TeclaDaGrade): string {
  switch (tecla) {
    case "ArrowLeft": return somarDias(data, -1);
    case "ArrowRight": return somarDias(data, 1);
    case "ArrowUp": return somarDias(data, -7);
    case "ArrowDown": return somarDias(data, 7);
    case "Home": return somarDias(data, -diaDaSemana(data));
    case "End": return somarDias(data, 6 - diaDaSemana(data));
    case "PageUp":
    case "PageDown": {
      const [a, m, d] = data.split("-").map(Number);
      const total = m - 1 + (tecla === "PageUp" ? -1 : 1);
      const ano = a + Math.floor(total / 12);
      const mes = ((total % 12) + 12) % 12 + 1;
      const dia = Math.min(d, diasNoMes(ano, mes));
      return `${String(ano).padStart(4, "0")}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
    }
  }
}

export function mesAnterior(mes: string): string {
  return moverFoco(`${mes}-01`, "PageUp").slice(0, 7);
}
export function mesSeguinte(mes: string): string {
  return moverFoco(`${mes}-01`, "PageDown").slice(0, 7);
}
/** Primeiro e último dia exibidos pela grade do mês (para a consulta). */
export function faixaDaGrade(mes: string): { de: string; ate: string } {
  const primeiro = `${mes}-01`;
  const de = somarDias(primeiro, -diaDaSemana(primeiro));
  return { de, ate: somarDias(de, 41) };
}
