// Utilidades de mês e de data para o motor. Tudo sobre datas de CALENDÁRIO em texto ISO
// ("AAAA-MM-DD"), sem fuso e sem relógio do sistema: o "hoje" sempre vem de fora (parâmetro).

const REGEX_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export function dataIsoValida(data: string): boolean {
  const m = REGEX_DATA.exec(data);
  if (!m) return false;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

/** Primeiro dia do mês da data: "2026-11-20" vira "2026-11-01". */
export function primeiroDiaDoMes(data: string): string {
  return `${data.slice(0, 7)}-01`;
}

/** Todas as datas pertencem ao mesmo mês? (lista vazia: sim) */
export function mesmoMes(datas: string[]): boolean {
  return datas.every((d) => d.slice(0, 7) === (datas[0] ?? d).slice(0, 7));
}

/** A data pertence ao mês cujo primeiro dia é `mes`? */
export function dataNoMes(data: string, mes: string): boolean {
  return data.slice(0, 7) === mes.slice(0, 7);
}

/** "2026-11-01" vira "novembro de 2026". */
export function rotuloDoMes(mes: string): string {
  const m = REGEX_DATA.exec(mes);
  if (!m) return mes;
  return `${MESES[Number(m[2]) - 1]} de ${m[1]}`;
}

/** "08/11" (dia e mês), como nas limitações ("15/11, Bateria: ..."). */
export function dataCurta(data: string): string {
  const m = REGEX_DATA.exec(data);
  return m ? `${m[3]}/${m[2]}` : data;
}

/** "08/11/2026". */
export function dataCompleta(data: string): string {
  const m = REGEX_DATA.exec(data);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : data;
}

/** Ordena datas ISO sem repetir. */
export function datasOrdenadas(datas: string[]): string[] {
  return [...new Set(datas)].sort();
}

/**
 * O mês em que o líder está trabalhando (036): o do rascunho futuro mais próximo; sem rascunho, o da próxima
 * escala; sem nenhuma, o mês de hoje. Escala cancelada ou passada não conta. Devolve o primeiro dia do mês.
 */
export function mesEmMontagem(hoje: string, escalas: { data: string; situacao: string }[]): string {
  const futuras = escalas.filter((e) => e.data >= hoje && e.situacao !== "cancelada");
  const rascunhos = futuras.filter((e) => e.situacao === "rascunho");
  const [primeira] = datasOrdenadas((rascunhos.length > 0 ? rascunhos : futuras).map((e) => e.data));
  return primeiroDiaDoMes(primeira ?? hoje);
}
