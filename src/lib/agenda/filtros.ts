// Parâmetros e filtros da tela da Agenda (feature 024, RF-005 e RF-008). Valor inválido NUNCA dá erro: cai no padrão.
import { DIAS_LISTA } from "./limites";
import { mesDe } from "./formatar";
import { somarDias } from "./repeticao";

export type Filtro = { tipo: "todos" | "meus" | "igreja" | "ministerio"; ministerioId?: string };
export type Parametros = { mes: string; filtro: Filtro; dias: number; anteriores: boolean };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const unico = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function lerParametros(sp: Record<string, string | string[] | undefined>, hoje: string): Parametros {
  const mesBruto = unico(sp.mes);
  const mes = mesBruto && /^\d{4}-(0[1-9]|1[0-2])$/.test(mesBruto) ? mesBruto : mesDe(hoje);

  const f = unico(sp.filtro) ?? "todos";
  let filtro: Filtro = { tipo: "todos" };
  if (f === "meus" || f === "igreja") filtro = { tipo: f };
  else if (f.startsWith("m:") && UUID.test(f.slice(2))) filtro = { tipo: "ministerio", ministerioId: f.slice(2).toLowerCase() };

  const diasBruto = Number(unico(sp.dias));
  const dias = Number.isInteger(diasBruto) && diasBruto >= DIAS_LISTA && diasBruto <= 360 && diasBruto % DIAS_LISTA === 0 ? diasBruto : DIAS_LISTA;

  return { mes, filtro, dias, anteriores: unico(sp.anteriores) === "1" };
}

export function textoDoFiltro(f: Filtro): string {
  return f.tipo === "todos" ? "todos" : f.tipo === "meus" ? "meus" : f.tipo === "igreja" ? "igreja" : `m:${f.ministerioId}`;
}

/** `meus`: eventos dos ministérios em que a pessoa participa (e os da igreja toda não entram). */
export function aplicarFiltro<T extends { ministerio_id: string | null }>(itens: T[], filtro: Filtro, meusMinisterios: ReadonlySet<string>): T[] {
  switch (filtro.tipo) {
    case "todos": return itens;
    case "igreja": return itens.filter((i) => i.ministerio_id === null);
    case "meus": return itens.filter((i) => i.ministerio_id !== null && meusMinisterios.has(i.ministerio_id));
    case "ministerio": return itens.filter((i) => i.ministerio_id === filtro.ministerioId);
  }
}

/** A janela da lista: os próximos `dias` a partir de hoje, ou os últimos 30 dias ("Anteriores"). */
export function janelaDaLista(hoje: string, dias: number, anteriores: boolean): { de: string; ate: string } {
  return anteriores ? { de: somarDias(hoje, -DIAS_LISTA), ate: somarDias(hoje, -1) } : { de: hoje, ate: somarDias(hoje, dias - 1) };
}
