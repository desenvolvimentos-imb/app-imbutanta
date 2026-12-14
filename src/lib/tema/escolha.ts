// Escolha do tema (028): regras puras, sem acesso ao navegador. A escolha mora só no aparelho (localStorage), nunca na conta.
// O contrato está em specs/028-acabamento-visual-padronizacao/contracts/tema.md.
export type Escolha = "claro" | "escuro" | "automatico";
export type TemaAplicado = "claro" | "escuro";

/** Chave do `localStorage` onde a escolha fica guardada neste aparelho. */
export const CHAVE_DO_TEMA = "im-butanta:tema";

export const ESCOLHAS: ReadonlyArray<{ valor: Escolha; rotulo: string }> = [
  { valor: "claro", rotulo: "Claro" },
  { valor: "escuro", rotulo: "Escuro" },
  { valor: "automatico", rotulo: "Automático (segue o aparelho)" },
];

/** Valor guardado → escolha. Ausente ou inválido vira `claro` (o padrão). */
export function lerEscolha(valor: unknown): Escolha {
  return valor === "escuro" || valor === "automatico" ? valor : "claro";
}

/** Escolha → tema que vale agora. `aparelhoEscuro` só pesa no Automático. */
export function resolver(escolha: Escolha, aparelhoEscuro: boolean): TemaAplicado {
  if (escolha === "automatico") return aparelhoEscuro ? "escuro" : "claro";
  return escolha === "escuro" ? "escuro" : "claro";
}
