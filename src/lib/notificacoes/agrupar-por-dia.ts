// Agrupa as notificações por dia, no fuso da igreja (America/Sao_Paulo), e formata a hora de cada um. Funções puras (feature 015, spec RF-003).
import { FUSO, hoje } from "@/lib/escalas/datas";

export type Grupo<T> = { dia: string; rotulo: string; itens: T[] };

/** Dia de calendário ("AAAA-MM-DD") de um instante, em São Paulo. */
function diaEmSaoPaulo(iso: string): string {
  return hoje(new Date(iso));
}

function diaAnterior(dia: string): string {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function rotuloDoDia(dia: string, hojeSp: string): string {
  if (dia === hojeSp) return "Hoje";
  if (dia === diaAnterior(hojeSp)) return "Ontem";
  return new Date(`${dia}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

/** Mantém a ordem recebida (do mais recente ao mais antigo) e junta os do mesmo dia. */
export function agruparPorDia<T extends { criado_em: string }>(itens: T[], agora: Date = new Date()): Grupo<T>[] {
  const hojeSp = hoje(agora);
  const grupos: Grupo<T>[] = [];
  for (const item of itens) {
    const dia = diaEmSaoPaulo(item.criado_em);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.dia === dia) ultimo.itens.push(item);
    else grupos.push({ dia, rotulo: rotuloDoDia(dia, hojeSp), itens: [item] });
  }
  return grupos;
}

/** "11:05", em São Paulo. */
export function horaDoNotificacao(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
}
