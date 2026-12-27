// Textos de data e hora da Agenda, sempre no horário de Brasília (feature 024, RF-030).
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** A data de HOJE em Brasília (AAAA-MM-DD), a partir de um instante. */
export function hojeEmBrasilia(agora: Date = new Date()): string {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
  return f.format(agora);
}

function diaDaSemana(data: string): number {
  const [a, m, d] = data.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}
function diferencaEmDias(data: string, base: string): number {
  const t = (s: string) => {
    const [a, m, d] = s.split("-").map(Number);
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((t(data) - t(base)) / 86400000);
}

/** "Hoje", "Amanhã" ou "sexta-feira, 18 de dezembro". */
export function rotuloDoDia(data: string, hoje: string): string {
  const dif = diferencaEmDias(data, hoje);
  if (dif === 0) return "Hoje";
  if (dif === 1) return "Amanhã";
  return `${DIAS[diaDaSemana(data)]}, ${textoDaData(data, false)}`;
}

/** A data em duas partes curtas, para a coluna ao lado das linhas: { semana: "qua", dia: "6 jan" }. */
export function diaCurto(data: string): { semana: string; dia: string } {
  const [, m, d] = data.split("-").map(Number);
  return { semana: DIAS[diaDaSemana(data)].slice(0, 3), dia: `${d} ${MESES[m - 1].slice(0, 3)}` };
}

/** "18 de dezembro" (com o ano quando `comAno`). */
export function textoDaData(data: string, comAno = true): string {
  const [a, m, d] = data.split("-").map(Number);
  return `${d} de ${MESES[m - 1]}${comAno ? ` de ${a}` : ""}`;
}

/** "20/12/2026" */
export function dataCurta(data: string): string {
  const [a, m, d] = data.split("-");
  return `${d}/${m}/${a}`;
}

function hora(h: string): string {
  const [hh, mm] = h.split(":").map(Number);
  return mm ? `${hh}h${String(mm).padStart(2, "0")}` : `${hh}h`;
}

/** "19h", "19h30", "19h às 20h30", "22h à 1h (dia seguinte)" ou "Dia inteiro". */
export function textoDoHorario(o: { hora_inicio: string | null; hora_fim: string | null; dia_inteiro: boolean }): string {
  if (o.dia_inteiro || !o.hora_inicio) return "Dia inteiro";
  if (!o.hora_fim) return hora(o.hora_inicio);
  const atravessa = o.hora_fim < o.hora_inicio;
  return atravessa ? `${hora(o.hora_inicio)} à ${hora(o.hora_fim)} (dia seguinte)` : `${hora(o.hora_inicio)} às ${hora(o.hora_fim)}`;
}

export function mesDe(data: string): string {
  return data.slice(0, 7);
}

export function nomeDoMes(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  return `${MESES[m - 1]} de ${a}`;
}
