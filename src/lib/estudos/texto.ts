// Texto dos estudos: o mesmo formato dos informativos mais título (`## `) e itálico (`*x*`).
// Contrato: specs/010-estudos-texto-video-fotos/contracts/formato-texto.md. A limpeza (`limparTexto`) é a
// MESMA função dos informativos; aqui só se ligam as duas formatações extras e se reexporta o que o app usa.
import { interpretarTexto, temTextoVisivel, type Bloco } from "@/lib/informativos/texto";

export { limparTexto } from "@/lib/informativos/texto";
export type { Bloco, Inline } from "@/lib/informativos/texto";

/** Desenha a árvore de um bloco de texto de estudo (com título e itálico ligados). */
export function interpretarTextoEstudo(texto: string): Bloco[] {
  return interpretarTexto(texto, { titulos: true, italico: true });
}

/** O texto tem algo para LER? Título vazio ("## ") também vale como vazio. Espelha `texto_estudo_valido`. */
export function temTextoVisivelEstudo(texto: string): boolean {
  return temTextoVisivel(texto, { titulos: true });
}
