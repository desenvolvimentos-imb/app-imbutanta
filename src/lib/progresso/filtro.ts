// Filtro de conclusão da lista de estudos (feature 017, RF-008): parâmetro `c` = `nao` ou `sim`; qualquer outro valor é "todos".
export type FiltroConclusao = "todos" | "nao" | "sim";

export function lerFiltroConclusao(valor: string | string[] | undefined): FiltroConclusao {
  const v = (Array.isArray(valor) ? valor[0] : valor)?.trim();
  return v === "nao" || v === "sim" ? v : "todos";
}
