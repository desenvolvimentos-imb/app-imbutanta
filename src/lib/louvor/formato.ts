// Formatação de datas e horas das versões das regras para a tela, sempre no fuso de Brasília.
// (O motor não usa isto: ele só trabalha com datas de calendário em texto ISO.)

const DATA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" });
const DATA_E_HORA = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
});

/** "28/11/2026" a partir de um instante (timestamp do banco). */
export const dataBrasileira = (instante: string): string => DATA.format(new Date(instante));

/** "28/11/2026 19:30". */
export const dataHoraBrasileira = (instante: string): string => DATA_E_HORA.format(new Date(instante)).replace(", ", " ");
