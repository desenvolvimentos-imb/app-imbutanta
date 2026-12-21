// ANOTAÇÕES EDITORIAIS DE REFERÊNCIA (feature 030): referência explícita (alvo canônico garantido) e "ignorar" (supressão do link
// automático), guardadas junto do campo. Offsets são UTF-16 do texto original, intervalo semiaberto (mesma convenção de
// `selectionStart/selectionEnd`). Puro: a gravação atômica e a revisão otimista são do banco (T029).
// Contrato: specs/030-biblia-no-app/contracts/referencias-e-interface.md ("Edição, inserção garantida e desfazer").
import { detectarReferencias, type OcorrenciaDeReferencia } from "./referencias";
import type { Catalogo } from "./catalogo";
import { z } from "zod";
import { anotacaoSchema, LIMITES, referenciaSchema, type Anotacao, type ReferenciaPedida } from "./validacao";

export type SegmentoDeLink = {
  inicio: number;
  fim: number;
  texto: string;
  referencia: ReferenciaPedida;
  origem: "automatica" | "explicita";
};

const sobrepoe = (a: { inicio: number; fim: number }, b: { inicio: number; fim: number }) => a.inicio < b.fim && b.inicio < a.fim;

/** Confere uma anotação contra o texto: intervalo dentro do texto, `texto_esperado` idêntico e alvo canônico válido. */
export function anotacaoValida(texto: string, a: Anotacao, catalogo?: Catalogo): boolean {
  if (a.inicio < 0 || a.fim <= a.inicio || a.fim > texto.length) return false;
  if (texto.slice(a.inicio, a.fim) !== a.texto_esperado) return false;
  if (a.tipo === "referencia") {
    if (!referenciaSchema.safeParse(a.referencia).success) return false;
    if (catalogo && !a.referencia.trechos.some((t) => catalogo.existeEmAlguma(a.referencia.livro, t.capitulo, t.inicio, t.fim))) return false;
  }
  return true;
}

/** Validação de um conjunto inteiro (usada ao salvar): sem anotação inválida, sem sobreposição, dentro do limite. */
export function validarAnotacoes(texto: string, itens: readonly Anotacao[], catalogo?: Catalogo): { ok: true } | { ok: false; motivo: string } {
  if (itens.length > LIMITES.anotacoesPorCampo) return { ok: false, motivo: "anotações demais no campo" };
  const ordenadas = [...itens].sort((a, b) => a.inicio - b.inicio);
  for (let i = 0; i < ordenadas.length; i++) {
    if (!anotacaoValida(texto, ordenadas[i], catalogo)) return { ok: false, motivo: "anotação não confere com o texto" };
    if (i > 0 && sobrepoe(ordenadas[i - 1], ordenadas[i])) return { ok: false, motivo: "anotações sobrepostas" };
  }
  return { ok: true };
}

/**
 * Reposiciona as anotações depois de uma edição do campo. Alteração antes de uma anotação desloca; depois, mantém; edição que
 * intercepta o trecho remove a anotação afetada. O texto esperado é reconferido: se não bate, a anotação cai (link nunca enganoso).
 */
export function deslocarAnotacoes(antigo: string, novo: string, itens: readonly Anotacao[]): Anotacao[] {
  if (antigo === novo) return [...itens];
  let p = 0;
  const max = Math.min(antigo.length, novo.length);
  while (p < max && antigo[p] === novo[p]) p++;
  let s = 0;
  while (s < max - p && antigo[antigo.length - 1 - s] === novo[novo.length - 1 - s]) s++;
  const fimAntigo = antigo.length - s; // fim da região alterada no texto antigo
  const delta = novo.length - antigo.length;
  const saida: Anotacao[] = [];
  for (const a of itens) {
    let r: Anotacao | null = null;
    if (a.fim <= p) r = a;
    else if (a.inicio >= fimAntigo) r = { ...a, inicio: a.inicio + delta, fim: a.fim + delta };
    if (r && novo.slice(r.inicio, r.fim) === r.texto_esperado) saida.push(r);
  }
  return saida;
}

/**
 * Links finais de um campo: a detecção automática, menos o que foi suprimido ("ignorar"), mais as referências explícitas. Anotação
 * explícita e detecção nunca se sobrepõem (a explícita vence). Anotação que não confere com o texto é ignorada.
 */
export function aplicarAnotacoes(texto: string, itens: readonly Anotacao[], catalogo: Catalogo): SegmentoDeLink[] {
  const validas = itens.filter((a) => anotacaoValida(texto, a));
  const ignorar = validas.filter((a) => a.tipo === "ignorar");
  const explicitas = validas.filter((a): a is Extract<Anotacao, { tipo: "referencia" }> => a.tipo === "referencia");

  const segmentos: SegmentoDeLink[] = explicitas.map((a) => ({
    inicio: a.inicio,
    fim: a.fim,
    texto: a.texto_esperado,
    referencia: a.referencia,
    origem: "explicita",
  }));
  for (const o of detectarReferencias(texto, catalogo)) {
    if (ignorar.some((x) => sobrepoe(x, o))) continue;
    if (explicitas.some((x) => sobrepoe(x, o))) continue;
    segmentos.push({ ...o, origem: "automatica" });
  }
  return segmentos.sort((a, b) => a.inicio - b.inicio);
}

/** "Manter como texto": suprime a ocorrência. A decisão nova substitui qualquer anotação que a sobreponha (a última vence). */
export function suprimirOcorrencia(texto: string, itens: readonly Anotacao[], o: OcorrenciaDeReferencia, novoId: () => string = () => crypto.randomUUID()): Anotacao[] {
  const resto = itens.filter((a) => !sobrepoe(a, o));
  return [...resto, { id: novoId(), tipo: "ignorar", inicio: o.inicio, fim: o.fim, texto_esperado: texto.slice(o.inicio, o.fim) }];
}

/** Remove a supressão (e qualquer anotação) que cobre o ponto, devolvendo o link automático. */
export function removerAnotacoesEm(itens: readonly Anotacao[], inicio: number, fim: number): Anotacao[] {
  return itens.filter((a) => !sobrepoe(a, { inicio, fim }));
}

/** Insere/substitui uma referência explícita no intervalo (a decisão nova substitui a anterior do mesmo intervalo). */
export function fixarReferencia(
  texto: string,
  itens: readonly Anotacao[],
  inicio: number,
  fim: number,
  referencia: ReferenciaPedida,
  novoId: () => string = () => crypto.randomUUID(),
): Anotacao[] {
  const resto = itens.filter((a) => !sobrepoe(a, { inicio, fim }));
  return [...resto, { id: novoId(), tipo: "referencia", inicio, fim, texto_esperado: texto.slice(inicio, fim), referencia }];
}

/**
 * Lê as anotações guardadas (JSON vindo do banco ou de um campo do formulário). Qualquer coisa fora da forma esperada vale como
 * "sem anotações": a detecção automática continua e nunca quebra a tela.
 */
export function lerAnotacoes(valor: unknown): Anotacao[] {
  let bruto = valor;
  if (typeof bruto === "string") {
    if (bruto.trim() === "") return [];
    try {
      bruto = JSON.parse(bruto);
    } catch {
      return [];
    }
  }
  const lido = z.array(anotacaoSchema).max(LIMITES.anotacoesPorCampo).safeParse(bruto ?? []);
  return lido.success ? lido.data : [];
}

/**
 * Fica só com as anotações que ainda conferem com o texto e não se sobrepõem (a mais antiga na ordem do texto vence).
 * Usada ao salvar: o servidor limpa o texto antes de gravar, e uma anotação que deixou de bater simplesmente cai.
 */
export function filtrarAnotacoes(texto: string, itens: readonly Anotacao[], catalogo?: Catalogo): Anotacao[] {
  const saida: Anotacao[] = [];
  for (const a of [...itens].sort((x, y) => x.inicio - y.inicio)) {
    if (saida.length >= LIMITES.anotacoesPorCampo) break;
    if (!anotacaoValida(texto, a, catalogo)) continue;
    if (saida.some((o) => sobrepoe(o, a))) continue;
    saida.push(a);
  }
  return saida;
}
