// Monta o endereço da Agenda com os parâmetros que a tela entende (`mes`, `filtro`, `dias`, `anteriores`). Só entra o que difere do padrão.
import { DIAS_LISTA } from "./limites";
import { textoDoFiltro, type Filtro } from "./filtros";

export function enderecoDaAgenda(p: { mes?: string; filtro?: Filtro; dias?: number; anteriores?: boolean }): string {
  const q = new URLSearchParams();
  if (p.filtro && p.filtro.tipo !== "todos") q.set("filtro", textoDoFiltro(p.filtro));
  if (p.mes) q.set("mes", p.mes);
  if (p.dias && p.dias !== DIAS_LISTA) q.set("dias", String(p.dias));
  if (p.anteriores) q.set("anteriores", "1");
  const s = q.toString();
  return s ? `/agenda?${s}` : "/agenda";
}
