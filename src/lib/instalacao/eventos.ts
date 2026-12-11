// Valores aceitos pelos contadores anônimos (feature 025). ESPELHAM os `check` da tabela `instalacao_contadores`: um teste compara os dois lados.
import type { Deteccao } from "./detectar";

export const SISTEMAS_CONTADOR = ["android", "ios", "outro"] as const;
export const NAVEGADORES_CONTADOR = ["chrome", "safari", "samsung", "firefox", "edge", "opera", "embutido", "outro"] as const;
export const EVENTOS_CONTADOR = ["guia_visto", "instalacao_confirmada"] as const;

export type SistemaContador = (typeof SISTEMAS_CONTADOR)[number];
export type NavegadorContador = (typeof NAVEGADORES_CONTADOR)[number];
export type EventoContador = (typeof EVENTOS_CONTADOR)[number];

/** Só o resultado agregado sai do aparelho: nunca o texto do navegador. */
export function valoresDoContador(d: Pick<Deteccao, "sistema" | "navegador">): { sistema: SistemaContador; navegador: NavegadorContador } {
  return { sistema: d.sistema, navegador: d.navegador };
}

/** Nomes para o cartão de Relatórios. */
export const NOME_SISTEMA: Record<SistemaContador, string> = { android: "Android", ios: "iPhone e iPad", outro: "Outro" };
export const NOME_NAVEGADOR: Record<NavegadorContador, string> = {
  chrome: "Chrome",
  safari: "Safari",
  samsung: "Samsung Internet",
  firefox: "Firefox",
  edge: "Edge",
  opera: "Opera",
  embutido: "Dentro de outro aplicativo",
  outro: "Outro",
};
