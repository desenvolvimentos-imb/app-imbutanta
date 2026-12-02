// Validação dos dados dos informativos (RF-008 a RF-017, RF-029, RF-036). Mensagens em pt-BR.
// A regra final (tamanhos, datas, escopo, permissões) também está no banco; aqui só se checa a FORMA.
// Em especial a validade é validada só como data real "AAAA-MM-DD": comparar com "hoje" é do banco
// (`hoje_sp()`), para a data do app nunca divergir do fuso de São Paulo.
import { z } from "zod";
import type { Resultado } from "@/lib/auth/validacao";
import { dataValida } from "@/lib/escalas/datas";
import { limparTexto, temTextoVisivel } from "@/lib/informativos/texto";

export const MAX_TITULO = 120;
export const MAX_TEXTO = 10000;
export const MAX_DESCRICAO_IMAGEM = 200;
export const LIMITE_PADRAO = 20;
/** Teto da gestão: a função do banco (`listar_informativos_gestao`) aceita no máximo 100. */
export const LIMITE_MAXIMO = 100;
/** Teto da lista dos leitores ("Mostrar mais" de 20 em 20 até aqui; CS-007 pede 200 informativos utilizáveis). */
export const LIMITE_MAXIMO_LISTA = 500;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validar<T>(esquema: z.ZodType<T>, entrada: unknown): Resultado<T> {
  const r = esquema.safeParse(entrada);
  if (r.success) return { ok: true, valor: r.data };
  return { ok: false, mensagem: r.error.issues[0]?.message ?? "Dado inválido." };
}

const vazioSeAusente = (v: unknown) => (v === null || v === undefined ? "" : v);

const esquemaTitulo = z
  .string("Informe um título de até 120 caracteres.")
  .trim()
  .min(1, "Informe o título do informativo.")
  .max(MAX_TITULO, `O título pode ter no máximo ${MAX_TITULO} caracteres.`);

// O texto é LIMPO aqui (marcas de HTML, links perigosos, invisíveis) antes de medir o tamanho.
const esquemaTexto = z
  .string("Informe o texto do informativo.")
  .transform(limparTexto)
  .pipe(
    z
      .string()
      .min(1, "Informe o texto do informativo.")
      .refine(temTextoVisivel, "Informe o texto do informativo.")
      .max(MAX_TEXTO, `O texto pode ter no máximo ${MAX_TEXTO.toLocaleString("pt-BR")} caracteres.`),
  );

// Validade é opcional: vazia ou ausente significa "sem validade".
const esquemaValidade = z
  .string()
  .trim()
  .refine((v) => v === "" || dataValida(v), "Informe uma validade válida.")
  .transform((v) => (v === "" ? null : v));

const esquemaDescricaoImagem = z
  .string("Escreva uma descrição curta da imagem, para quem usa leitor de tela.")
  .trim()
  .min(1, "Escreva uma descrição curta da imagem, para quem usa leitor de tela.")
  .max(MAX_DESCRICAO_IMAGEM, `A descrição da imagem pode ter no máximo ${MAX_DESCRICAO_IMAGEM} caracteres.`);

const esquemaId = z.string("Identificador inválido.").regex(UUID, "Identificador inválido.");

// Escopo na criação: "geral" ou o id de um ministério.
const esquemaEscopo = z
  .string("Escolha para quem é o informativo.")
  .trim()
  .refine((v) => v === "geral" || UUID.test(v), "Escolha para quem é o informativo.")
  .transform((v) => (v === "geral" ? null : v));

export const validarTitulo = (v: unknown) => validar(esquemaTitulo, v);
export const validarTexto = (v: unknown) => validar(esquemaTexto, v);
export const validarValidade = (v: unknown) => validar(esquemaValidade, vazioSeAusente(v));
export const validarDescricaoImagem = (v: unknown) => validar(esquemaDescricaoImagem, v);
export const validarId = (v: unknown) => validar(esquemaId, v);
/** `null` no resultado significa informativo geral. */
export const validarEscopo = (v: unknown) => validar(esquemaEscopo, v);

/** Caixa de seleção do formulário: marcada chega como "on", "true" ou "1". */
export function lerMarcacao(v: unknown): boolean {
  return v === true || v === "on" || v === "true" || v === "1";
}

export type DadosDoInformativo = {
  titulo: string;
  texto: string;
  validade: string | null;
  fixado: boolean;
  publico: boolean;
};

/** Valida o formulário de criação e de edição (sem o escopo). Devolve a primeira mensagem de erro. */
export function validarDadosDoInformativo(entrada: {
  titulo?: unknown;
  texto?: unknown;
  validade?: unknown;
  fixado?: unknown;
  publico?: unknown;
}): Resultado<DadosDoInformativo> {
  const titulo = validarTitulo(entrada.titulo);
  if (!titulo.ok) return titulo;
  const texto = validarTexto(entrada.texto);
  if (!texto.ok) return texto;
  const validade = validarValidade(entrada.validade);
  if (!validade.ok) return validade;
  return {
    ok: true,
    valor: {
      titulo: titulo.valor,
      texto: texto.valor,
      validade: validade.valor,
      fixado: lerMarcacao(entrada.fixado),
      publico: lerMarcacao(entrada.publico),
    },
  };
}

// Filtros de tela (endereço da página) ---------------------------------------------------------
// Valores estranhos NUNCA dão erro: voltam ao padrão (o endereço pode ter sido mexido à mão).

export type FiltroLista = { tipo: "todos" } | { tipo: "gerais" } | { tipo: "ministerio"; id: string };

function primeiro(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/** `limite` da lista: inteiro de 1 até o teto (100 por padrão); ausente ou estranho volta ao padrão (20). */
export function lerLimite(v: string | string[] | undefined, teto: number = LIMITE_MAXIMO): number {
  const n = Number(primeiro(v));
  if (!Number.isInteger(n) || n < 1) return LIMITE_PADRAO;
  return Math.min(n, teto);
}

/** Filtros da lista dos leitores: `f` = `gerais` ou o id de um ministério; `limite` (até 500). */
export function lerFiltrosDaLista(busca: { f?: string | string[]; limite?: string | string[] }): {
  filtro: FiltroLista;
  limite: number;
} {
  const f = primeiro(busca.f)?.trim();
  let filtro: FiltroLista = { tipo: "todos" };
  if (f === "gerais") filtro = { tipo: "gerais" };
  else if (f && UUID.test(f)) filtro = { tipo: "ministerio", id: f.toLowerCase() };
  return { filtro, limite: lerLimite(busca.limite, LIMITE_MAXIMO_LISTA) };
}

export type FiltroEscopoGestao = { tipo: "todos" } | { tipo: "geral" } | { tipo: "ministerio"; id: string };
export type SituacaoGestao = "rascunho" | "publicado" | "arquivado";
const SITUACOES: readonly SituacaoGestao[] = ["rascunho", "publicado", "arquivado"];

/** Filtros da tela "Gerenciar informativos": `escopo` (`geral` ou id), `situacao` e `limite`. */
export function lerFiltrosDaGestao(busca: {
  escopo?: string | string[];
  situacao?: string | string[];
  limite?: string | string[];
}): { escopo: FiltroEscopoGestao; situacao: SituacaoGestao | null; limite: number } {
  const e = primeiro(busca.escopo)?.trim();
  const s = primeiro(busca.situacao)?.trim();
  let escopo: FiltroEscopoGestao = { tipo: "todos" };
  if (e === "geral") escopo = { tipo: "geral" };
  else if (e && UUID.test(e)) escopo = { tipo: "ministerio", id: e.toLowerCase() };
  const situacao = SITUACOES.find((x) => x === s) ?? null;
  return { escopo, situacao, limite: lerLimite(busca.limite) };
}
