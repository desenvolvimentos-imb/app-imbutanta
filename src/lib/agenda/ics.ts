// Arquivo de calendário (.ics) de UMA ocorrência (feature 024, RF-014). Sem assinatura de calendário: nada de METHOD nem endereço de feed.
// Horário de Brasília com fuso explícito (VTIMEZONE fixo em -03:00: o Brasil não tem horário de verão desde 2019).
import { somarDias } from "./repeticao";
import type { Ocorrencia } from "./tipos";

const FIM_DE_LINHA = "\r\n";

/** Escapa o texto de um valor (RFC 5545): barra, ponto e vírgula, vírgula e quebras de linha. */
export function escaparTexto(texto: string): string {
  return texto.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Dobra a linha em até 75 bytes (UTF-8), sem cortar um caractere ao meio. A continuação começa com um espaço. */
export function dobrarLinha(linha: string): string {
  const enc = new TextEncoder();
  if (enc.encode(linha).length <= 75) return linha;
  const partes: string[] = [];
  let atual = "";
  let limite = 75;
  for (const ch of linha) {
    if (enc.encode(atual + ch).length > limite) {
      partes.push(atual);
      atual = ch;
      limite = 74; // o espaço de continuação conta 1 byte
    } else atual += ch;
  }
  if (atual) partes.push(atual);
  return partes.join(FIM_DE_LINHA + " ");
}

const compacta = (data: string) => data.replace(/-/g, "");
const compactaHora = (hora: string) => hora.slice(0, 5).replace(":", "") + "00";

function carimbo(agora: Date): string {
  return agora.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function montarIcs(o: Ocorrencia, agora: Date = new Date()): string {
  const linhas: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//IM Butanta//Agenda//PT",
    "CALSCALE:GREGORIAN",
    "BEGIN:VTIMEZONE",
    "TZID:America/Sao_Paulo",
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:-0300",
    "TZOFFSETTO:-0300",
    "TZNAME:-03",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:${o.ocorrencia_id}@imbutanta`,
    `DTSTAMP:${carimbo(agora)}`,
  ];

  if (o.dia_inteiro || !o.hora_inicio) {
    linhas.push(`DTSTART;VALUE=DATE:${compacta(o.data)}`, `DTEND;VALUE=DATE:${compacta(somarDias(o.data, 1))}`);
  } else {
    linhas.push(`DTSTART;TZID=America/Sao_Paulo:${compacta(o.data)}T${compactaHora(o.hora_inicio)}`);
    if (o.hora_fim) {
      const dataFim = o.hora_fim < o.hora_inicio ? somarDias(o.data, 1) : o.data;
      linhas.push(`DTEND;TZID=America/Sao_Paulo:${compacta(dataFim)}T${compactaHora(o.hora_fim)}`);
    }
  }

  linhas.push(`SUMMARY:${escaparTexto(o.titulo)}`);
  if (o.local) linhas.push(`LOCATION:${escaparTexto(o.local)}`);
  const descricao = [o.descricao, o.link].filter(Boolean).join("\n\n");
  if (descricao) linhas.push(`DESCRIPTION:${escaparTexto(descricao)}`);
  if (o.cancelada) linhas.push("STATUS:CANCELLED");
  linhas.push("END:VEVENT", "END:VCALENDAR");
  return linhas.map(dobrarLinha).join(FIM_DE_LINHA) + FIM_DE_LINHA;
}
