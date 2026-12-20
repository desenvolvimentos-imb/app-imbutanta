// VALIDAÇÃO (Zod) dos formatos da Bíblia (feature 030): referência pedida, anotações editoriais, índice, capítulo e manifesto do
// pacote público. Fonte: data-model.md e contracts/. Nada aqui aceita HTML, URL de usuário ou texto fora dos limites.
import { z } from "zod";

export const LIMITES = {
  /** Trechos por referência (contrato de referências). */
  trechosPorReferencia: 20,
  /** Maior número de capítulo ou versículo aceito. */
  numeroMaximo: 999,
  /** Extensão textual máxima de uma referência. */
  caracteresPorReferencia: 512,
  /** Anotações por campo (teto defensivo, não funcional). */
  anotacoesPorCampo: 200,
} as const;

const numero = z.int().min(1).max(LIMITES.numeroMaximo);
const idLivro = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(40);
const idVersao = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(60);

export const trechoSchema = z
  .strictObject({ capitulo: numero, inicio: numero.optional(), fim: numero.optional() })
  .refine((t) => (t.inicio === undefined ? t.fim === undefined : t.fim === undefined || t.fim >= t.inicio), {
    message: "intervalo inválido",
  });

export const referenciaSchema = z.strictObject({
  livro: idLivro,
  trechos: z.array(trechoSchema).min(1).max(LIMITES.trechosPorReferencia),
});

const baseAnotacao = {
  id: z.uuid(),
  // Offsets UTF-16, intervalo semiaberto [inicio, fim).
  inicio: z.int().min(0),
  fim: z.int().min(1),
  texto_esperado: z.string().min(1).max(LIMITES.caracteresPorReferencia),
};

export const anotacaoSchema = z
  .discriminatedUnion("tipo", [
    z.strictObject({ ...baseAnotacao, tipo: z.literal("referencia"), referencia: referenciaSchema }),
    z.strictObject({ ...baseAnotacao, tipo: z.literal("ignorar") }),
  ])
  .refine((a) => a.fim > a.inicio, { message: "intervalo vazio" });

export const conjuntoAnotacoesSchema = z.strictObject({
  esquema: z.literal(1),
  revisao: z.int().min(0),
  itens: z.array(anotacaoSchema).max(LIMITES.anotacoesPorCampo),
});

// ─── Pacote público ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Caminho relativo permitido: sem URL, sem `..`, sem barra inicial, só JSON. */
export const caminhoDoPacoteSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9][a-z0-9/_.-]*\.json$/)
  .refine((c) => !c.split("/").some((p) => p === ".." || p === "." || p === ""), { message: "caminho inseguro" });

export const indiceSchema = z.strictObject({
  esquema: z.literal(1),
  versao: idVersao,
  revisao: z.string().min(1).max(60),
  livros: z
    .array(
      z.strictObject({
        livro: idLivro,
        capitulos: z
          .array(z.strictObject({ capitulo: numero, numeros: z.array(numero).min(1).max(999) }))
          .min(1)
          .max(200),
      }),
    )
    .min(1),
});

export const unidadeSchema = z.strictObject({
  numero,
  segmento: z.string().min(1).max(8).optional(),
  // Texto simples: sem HTML (o pacote não aceita marcação).
  texto: z
    .string()
    .min(1)
    .max(5000)
    .refine((t) => !/[<>]/.test(t), { message: "texto não pode conter HTML" }),
});

export const capituloSchema = z.strictObject({
  versao: idVersao,
  revisao: z.string().min(1).max(60),
  livro: idLivro,
  capitulo: numero,
  unidades: z.array(unidadeSchema).min(1),
});

export const manifestoSchema = z.strictObject({
  esquema: z.literal(1),
  versao: idVersao,
  nome: z.string().min(1),
  edicao: z.string().min(1),
  variante: z.string().min(1),
  revisao: z.string().min(1).max(60),
  licenca: z.string().min(1),
  fonte: z.string().min(1),
  evidencias: z.array(z.string().min(1)).min(1),
  verificado_em: z.iso.date(),
  atribuicao: z.string().min(1),
  alteracoes: z.array(z.string().min(1)),
  indice: caminhoDoPacoteSchema,
  arquivos: z
    .array(
      z.strictObject({
        caminho: caminhoDoPacoteSchema,
        bytes: z.int().min(0),
        digest: z.string().regex(/^sha256-[0-9a-f]{64}$/),
      }),
    )
    .min(1),
  bytes_totais: z.int().min(0),
});

export type ReferenciaPedida = z.infer<typeof referenciaSchema>;
export type Trecho = z.infer<typeof trechoSchema>;
export type Anotacao = z.infer<typeof anotacaoSchema>;
export type ConjuntoAnotacoes = z.infer<typeof conjuntoAnotacoesSchema>;
export type Indice = z.infer<typeof indiceSchema>;
export type CapituloJson = z.infer<typeof capituloSchema>;
export type Manifesto = z.infer<typeof manifestoSchema>;
