// Datas dos informativos, sempre no fuso da igreja (America/Sao_Paulo), como nas escalas e nas
// consultas: "publicado em", "editado em" e "validade" precisam mostrar o mesmo dia para todos
// (RF-042). A regra oficial ("hoje", "vencido", "novo") vive no banco; isto só formata o que se vê.
import { FUSO, hoje as hojeEmSaoPaulo } from "@/lib/escalas/datas";

export { FUSO };

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
] as const;

const SO_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** O dia, em São Paulo, de um instante (texto ISO ou Date), no formato "AAAA-MM-DD". */
export function diaEmSaoPaulo(instante: string | Date): string {
  return hojeEmSaoPaulo(typeof instante === "string" ? new Date(instante) : instante);
}

/**
 * "6 de dezembro de 2026". Aceita uma data de calendário ("AAAA-MM-DD", como a validade, sem
 * conversão de fuso) ou um instante (texto ISO/Date, convertido para o dia em São Paulo).
 */
export function formatarDataInformativo(valor: string | Date): string {
  const dia = typeof valor === "string" && SO_DATA.test(valor) ? valor : diaEmSaoPaulo(valor);
  const m = SO_DATA.exec(dia);
  if (!m) return String(valor);
  return `${Number(m[3])} de ${MESES[Number(m[2]) - 1]} de ${m[1]}`;
}

/** "23h30", a hora de um instante em São Paulo. */
export function formatarHoraInformativo(instante: string | Date): string {
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(typeof instante === "string" ? new Date(instante) : instante);
  const p = Object.fromEntries(partes.map((x) => [x.type, x.value]));
  return `${p.hour}h${p.minute}`;
}

/** "6 de dezembro de 2026, às 23h30" (instante em São Paulo). */
export function formatarDataHoraInformativo(instante: string | Date): string {
  return `${formatarDataInformativo(instante)}, às ${formatarHoraInformativo(instante)}`;
}
