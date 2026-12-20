// INCLUIR REFERÊNCIA AO ESCREVER (feature 030, FR-010/011): gera o texto legível e a anotação com o alvo canônico explícito, na
// posição do cursor ou no lugar da seleção. Puro (a interface do seletor é `IncluirReferencia.tsx`). Contrato: contracts/referencias-e-interface.md.
import type { Catalogo } from "./catalogo";
import { deslocarAnotacoes, fixarReferencia } from "./anotacoes";
import { formatarReferencia, intervalosDeEndereco } from "./referencias";
import { referenciaSchema, type Anotacao, type ReferenciaPedida } from "./validacao";

export type ResultadoInclusao =
  | { ok: true; texto: string; /** Posição do cursor depois do rótulo inserido. */ cursor: number; anotacoes: Anotacao[]; inserido: { inicio: number; fim: number } }
  | { ok: false; erro: "referencia_invalida" | "limite_do_campo" | "dentro_de_link" | "selecao_invalida" };

/** A referência só confirma se é válida e se ao menos um trecho existe em alguma versão publicada (intervalo inválido não confirma). */
export function referenciaConfirmavel(ref: ReferenciaPedida, catalogo: Catalogo): boolean {
  if (!referenciaSchema.safeParse(ref).success) return false;
  return ref.trechos.every((t) => catalogo.existeEmAlguma(ref.livro, t.capitulo, t.inicio, t.fim));
}

/** O intervalo toca um endereço (URL, e-mail) ou um link Markdown `[rótulo](destino)`? Nesses lugares não se insere. */
export function dentroDeLink(texto: string, inicio: number, fim: number): boolean {
  const toca = (a: number, b: number) => inicio < b && a < fim ? true : inicio === fim && inicio > a && inicio < b;
  if (intervalosDeEndereco(texto).some(([a, b]) => toca(a, b))) return true;
  for (const m of texto.matchAll(/\[[^\]\n]*\]\([^)\n]*\)/g)) if (toca(m.index, m.index + m[0].length)) return true;
  return false;
}

export function inserirReferencia(args: {
  texto: string;
  selecaoInicio: number;
  selecaoFim: number;
  referencia: ReferenciaPedida;
  anotacoes: readonly Anotacao[];
  catalogo: Catalogo;
  /** Limite de caracteres do campo (o do formulário). */
  limite?: number;
  novoId?: () => string;
}): ResultadoInclusao {
  const { texto, selecaoInicio: a, selecaoFim: b, referencia, anotacoes, catalogo, limite, novoId } = args;
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < a || b > texto.length) return { ok: false, erro: "selecao_invalida" };
  if (!referenciaConfirmavel(referencia, catalogo)) return { ok: false, erro: "referencia_invalida" };
  if (dentroDeLink(texto, a, b)) return { ok: false, erro: "dentro_de_link" };

  const rotulo = formatarReferencia(referencia);
  const novo = texto.slice(0, a) + rotulo + texto.slice(b);
  if (limite !== undefined && novo.length > limite) return { ok: false, erro: "limite_do_campo" };

  const deslocadas = deslocarAnotacoes(texto, novo, anotacoes);
  const fim = a + rotulo.length;
  return {
    ok: true,
    texto: novo,
    cursor: fim,
    anotacoes: fixarReferencia(novo, deslocadas, a, fim, referencia, novoId),
    inserido: { inicio: a, fim },
  };
}
