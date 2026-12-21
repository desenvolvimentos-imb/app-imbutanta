import { formatarData, formatarDataHora } from "@/lib/escalas/datas";
import type { CultoDaFolha, EscalaDaFolha } from "./tipos";

export const ROTULO_DIVERGENCIA = "Data/horário diferente do culto";
export const ROTULO_CULTO_CANCELADO = "Culto cancelado";

type DataDoCulto = Pick<CultoDaFolha, "data" | "hora_inicio" | "dia_inteiro">;
type DataDaEscala = Pick<EscalaDaFolha, "data" | "horario">;

function comSegundos(horario: string) {
  return horario.length === 5 ? `${horario}:00` : horario;
}

export function escalaDivergeDoCulto(escala: DataDaEscala, culto: DataDoCulto): boolean {
  return escala.data !== culto.data || (
    !culto.dia_inteiro && culto.hora_inicio !== null && comSegundos(escala.horario) !== comSegundos(culto.hora_inicio)
  );
}

export function textoDaDivergencia(escala: DataDaEscala & { evento: string }, culto: DataDoCulto): string | null {
  if (!escalaDivergeDoCulto(escala, culto)) return null;
  const dataDoCulto = culto.dia_inteiro || !culto.hora_inicio
    ? `${formatarData(culto.data)} (dia inteiro)`
    : formatarDataHora(culto.data, culto.hora_inicio);
  return `A escala ${escala.evento} está em ${formatarDataHora(escala.data, escala.horario)}. O culto está em ${dataDoCulto}.`;
}

export function avisosDoCulto({ cancelado, divergente }: { cancelado: boolean; divergente: boolean }): string[] {
  const avisos: string[] = [];
  if (cancelado) avisos.push(ROTULO_CULTO_CANCELADO);
  if (divergente) avisos.push(ROTULO_DIVERGENCIA);
  return avisos;
}
