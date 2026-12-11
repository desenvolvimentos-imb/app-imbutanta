// A escolha "Lista | Mês" fica só neste aparelho (feature 024, RF-005). Qualquer falha de armazenamento é ignorada: a tela funciona sem isso.
export type Visao = "lista" | "mes";
const CHAVE = "agenda:visao";

export function lerVisao(): Visao | null {
  try {
    const v = window.localStorage.getItem(CHAVE);
    return v === "lista" || v === "mes" ? v : null;
  } catch {
    return null;
  }
}

export function gravarVisao(v: Visao): void {
  try {
    window.localStorage.setItem(CHAVE, v);
  } catch {
    /* sem armazenamento: a escolha vale só nesta visita */
  }
}
