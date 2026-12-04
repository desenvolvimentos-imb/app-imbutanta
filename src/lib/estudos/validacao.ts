// Validação dos dados dos estudos (RF-027 a RF-032, RF-036). Mensagens em pt-BR, no tom das telas.
// A regra final (tamanhos, escopo, permissões, imagens) também está no banco (`salvar_estudo`); aqui se checa a FORMA
// antes de chamar o banco, para a pessoa receber uma mensagem que diz QUAL campo ou bloco precisa de atenção.
// Contrato do JSON: specs/010-estudos-texto-video-fotos/contracts/banco-rpc.md (`salvar_estudo`).
import { z } from "zod";
import type { Resultado } from "@/lib/auth/validacao";
import { limparTexto, temTextoVisivelEstudo } from "@/lib/estudos/texto";

export const MAX_TITULO = 120;
export const MAX_RESUMO = 300;
export const MAX_TEXTO_BLOCO = 10000;
export const MAX_BLOCOS = 30;
/** Fotos por estudo, contando a capa (RF-032). */
export const MAX_FOTOS = 20;
export const MAX_TITULO_VIDEO = 100;
export const MAX_DESCRICAO = 200;
export const MAX_LEGENDA = 150;
/** A lista cresce de 10 em 10 ("Carregar mais"). */
export const LIMITE_PADRAO = 10;
/** Teto da lista dos leitores (CS-007 pede 200 estudos utilizáveis; 10 por vez). */
export const LIMITE_MAXIMO_LISTA = 500;
/** Teto da gestão. */
export const LIMITE_MAXIMO_GESTAO = 100;
export const MAX_BUSCA = 100;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ID_VIDEO = /^[A-Za-z0-9_-]{11}$/;

export const MENSAGEM_DESCRICAO_FOTO = "Escreva uma descrição curta da foto, para quem usa leitor de tela.";
export const MENSAGEM_DESCRICAO_CAPA = "Escreva uma descrição curta da capa, para quem usa leitor de tela.";

function validar<T>(esquema: z.ZodType<T>, entrada: unknown): Resultado<T> {
  const r = esquema.safeParse(entrada);
  if (r.success) return { ok: true, valor: r.data };
  return { ok: false, mensagem: r.error.issues[0]?.message ?? "Dado inválido." };
}

const esquemaTitulo = z
  .string("Informe o título do estudo.")
  .trim()
  .min(1, "Informe o título do estudo.")
  .max(MAX_TITULO, `O título pode ter no máximo ${MAX_TITULO} caracteres.`);

// O resumo é texto simples: o que a pessoa digitar aparece como texto, com as marcas literais.
const esquemaResumo = z
  .string("Informe o resumo do estudo.")
  .trim()
  .min(1, "Informe o resumo do estudo.")
  .max(MAX_RESUMO, `O resumo pode ter no máximo ${MAX_RESUMO} caracteres.`);

const esquemaId = z.string("Identificador inválido.").regex(UUID, "Identificador inválido.");

// Escopo na criação: "geral" ou o id de um ministério.
const esquemaEscopo = z
  .string("Escolha para quem é o estudo.")
  .trim()
  .refine((v) => v === "geral" || UUID.test(v), "Escolha para quem é o estudo.")
  .transform((v) => (v === "geral" ? null : v));

export const validarTitulo = (v: unknown) => validar(esquemaTitulo, v);
export const validarResumo = (v: unknown) => validar(esquemaResumo, v);
export const validarId = (v: unknown) => validar(esquemaId, v);
/** `null` no resultado significa estudo geral. */
export const validarEscopo = (v: unknown) => validar(esquemaEscopo, v);

// Conteúdo do estudo --------------------------------------------------------------------------------------

export type FotoValida = { imagemId: string; descricao: string; legenda: string | null };
export type BlocoValido =
  | { id: string; tipo: "texto"; texto: string }
  | { id: string; tipo: "video"; videoId: string; titulo: string; previaId: string | null }
  | { id: string; tipo: "fotos"; fotos: FotoValida[] };
export type CapaValida = { imagemId: string; descricao: string };
export type ConteudoValido = {
  titulo: string;
  resumo: string;
  capa: CapaValida | null;
  blocos: BlocoValido[];
};

type Objeto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Objeto => typeof v === "object" && v !== null && !Array.isArray(v);
const texto = (v: unknown) => (typeof v === "string" ? v : "");

function validarDescricao(v: unknown, mensagem: string): Resultado<string> {
  const d = texto(v).trim();
  if (d === "") return { ok: false, mensagem };
  if (d.length > MAX_DESCRICAO) {
    return { ok: false, mensagem: `A descrição da imagem pode ter no máximo ${MAX_DESCRICAO} caracteres.` };
  }
  return { ok: true, valor: d };
}

function validarBloco(bruto: unknown, posicao: number): Resultado<BlocoValido> {
  const nome = `Bloco ${posicao}`;
  if (!ehObjeto(bruto)) return { ok: false, mensagem: `${nome}: conteúdo inválido. Remova o bloco e adicione de novo.` };
  const id = validarId(bruto.id);
  if (!id.ok) return { ok: false, mensagem: `${nome}: ${id.mensagem}` };

  if (bruto.tipo === "texto") {
    // O texto é LIMPO aqui (marcas de HTML, links perigosos, invisíveis) antes de medir o tamanho.
    const limpo = limparTexto(texto(bruto.texto));
    if (limpo === "" || !temTextoVisivelEstudo(limpo)) {
      return { ok: false, mensagem: `${nome} (texto) está vazio. Escreva algo ou remova o bloco.` };
    }
    if (limpo.length > MAX_TEXTO_BLOCO) {
      return {
        ok: false,
        mensagem: `${nome} (texto): o texto pode ter no máximo ${MAX_TEXTO_BLOCO.toLocaleString("pt-BR")} caracteres.`,
      };
    }
    return { ok: true, valor: { id: id.valor, tipo: "texto", texto: limpo } };
  }

  if (bruto.tipo === "video") {
    const videoId = texto(bruto.videoId).trim();
    if (!ID_VIDEO.test(videoId)) {
      return { ok: false, mensagem: `${nome} (vídeo): informe um link do YouTube e toque em Verificar.` };
    }
    const titulo = texto(bruto.titulo).trim();
    if (titulo === "") return { ok: false, mensagem: `${nome} (vídeo): informe o título do vídeo.` };
    if (titulo.length > MAX_TITULO_VIDEO) {
      return { ok: false, mensagem: `${nome} (vídeo): o título pode ter no máximo ${MAX_TITULO_VIDEO} caracteres.` };
    }
    const previa = bruto.previaId;
    if (previa !== null && previa !== undefined && !(typeof previa === "string" && UUID.test(previa))) {
      return { ok: false, mensagem: `${nome} (vídeo): a pré-visualização é inválida. Verifique o link de novo.` };
    }
    return { ok: true, valor: { id: id.valor, tipo: "video", videoId, titulo, previaId: (previa as string | null | undefined) ?? null } };
  }

  if (bruto.tipo === "fotos") {
    const lista = Array.isArray(bruto.fotos) ? bruto.fotos : [];
    if (lista.length === 0) {
      return { ok: false, mensagem: `${nome} (fotos): adicione ao menos uma foto ou remova o bloco.` };
    }
    const fotos: FotoValida[] = [];
    for (const [i, bruta] of lista.entries()) {
      const rotulo = `${nome} (fotos), foto ${i + 1}`;
      if (!ehObjeto(bruta)) return { ok: false, mensagem: `${rotulo}: inválida. Remova a foto e adicione de novo.` };
      const imagemId = validarId(bruta.imagemId);
      if (!imagemId.ok) return { ok: false, mensagem: `${rotulo}: ${imagemId.mensagem}` };
      const descricao = validarDescricao(bruta.descricao, MENSAGEM_DESCRICAO_FOTO);
      if (!descricao.ok) return { ok: false, mensagem: `${rotulo}: ${descricao.mensagem}` };
      const legenda = texto(bruta.legenda).trim();
      if (legenda.length > MAX_LEGENDA) {
        return { ok: false, mensagem: `${rotulo}: a legenda pode ter no máximo ${MAX_LEGENDA} caracteres.` };
      }
      fotos.push({ imagemId: imagemId.valor, descricao: descricao.valor, legenda: legenda === "" ? null : legenda });
    }
    return { ok: true, valor: { id: id.valor, tipo: "fotos", fotos } };
  }

  return { ok: false, mensagem: `${nome}: tipo de bloco desconhecido. Remova o bloco e adicione de novo.` };
}

/**
 * Valida a FORMA do estudo inteiro (título, resumo, capa e blocos) e devolve os dados limpos. A primeira
 * mensagem de erro diz qual campo ou bloco precisa de atenção (RF-027, RF-031). Um estudo sem blocos é aceito
 * aqui: rascunho pode ser salvo sem blocos (a regra de "ao menos um bloco" é só da publicação, no banco).
 */
export function validarConteudoDoEstudo(entrada: unknown): Resultado<ConteudoValido> {
  if (!ehObjeto(entrada)) return { ok: false, mensagem: "Dados do estudo inválidos." };

  const titulo = validarTitulo(entrada.titulo);
  if (!titulo.ok) return titulo;
  const resumo = validarResumo(entrada.resumo);
  if (!resumo.ok) return resumo;

  let capa: CapaValida | null = null;
  if (entrada.capa !== null && entrada.capa !== undefined) {
    if (!ehObjeto(entrada.capa)) return { ok: false, mensagem: "A capa é inválida. Remova-a e escolha de novo." };
    const imagemId = validarId(entrada.capa.imagemId);
    if (!imagemId.ok) return { ok: false, mensagem: `Capa: ${imagemId.mensagem}` };
    const descricao = validarDescricao(entrada.capa.descricao, MENSAGEM_DESCRICAO_CAPA);
    if (!descricao.ok) return descricao;
    capa = { imagemId: imagemId.valor, descricao: descricao.valor };
  }

  const brutos = Array.isArray(entrada.blocos) ? entrada.blocos : [];
  if (brutos.length > MAX_BLOCOS) {
    return { ok: false, mensagem: `Um estudo pode ter no máximo ${MAX_BLOCOS} blocos. Remova alguns blocos.` };
  }
  const blocos: BlocoValido[] = [];
  for (const [i, bruto] of brutos.entries()) {
    const bloco = validarBloco(bruto, i + 1);
    if (!bloco.ok) return bloco;
    blocos.push(bloco.valor);
  }

  const ids = blocos.map((b) => b.id.toLowerCase());
  if (new Set(ids).size !== ids.length) {
    return { ok: false, mensagem: "Há blocos repetidos. Recarregue a página e tente de novo." };
  }

  const fotos = blocos.reduce((n, b) => n + (b.tipo === "fotos" ? b.fotos.length : 0), 0) + (capa ? 1 : 0);
  if (fotos > MAX_FOTOS) {
    return { ok: false, mensagem: `Um estudo pode ter no máximo ${MAX_FOTOS} fotos, contando a capa. Remova algumas fotos.` };
  }

  return { ok: true, valor: { titulo: titulo.valor, resumo: resumo.valor, capa, blocos } };
}

/**
 * O JSON que `salvar_estudo` recebe (contracts/banco-rpc.md): nomes em snake_case e a ORDEM do array é a ordem do
 * estudo. `p_ministerio` e `p_id` não entram aqui: quem chama sabe se está criando ou atualizando.
 */
export function montarJsonDoBanco(conteudo: ConteudoValido): { p_capa: unknown; p_blocos: unknown[] } {
  return {
    p_capa: conteudo.capa ? { imagem_id: conteudo.capa.imagemId, descricao: conteudo.capa.descricao } : null,
    p_blocos: conteudo.blocos.map((b) => {
      if (b.tipo === "texto") return { id: b.id, tipo: "texto", texto: b.texto };
      if (b.tipo === "video") {
        return { id: b.id, tipo: "video", video_id: b.videoId, titulo: b.titulo, previa_id: b.previaId };
      }
      return {
        id: b.id,
        tipo: "fotos",
        fotos: b.fotos.map((f) => ({ imagem_id: f.imagemId, descricao: f.descricao, legenda: f.legenda })),
      };
    }),
  };
}

// Filtros de tela (endereço da página) -----------------------------------------------------------------------
// Valores estranhos NUNCA dão erro: voltam ao padrão (o endereço pode ter sido mexido à mão).

export type FiltroLista = { tipo: "todos" } | { tipo: "igreja" } | { tipo: "ministerio"; id: string };

function primeiro(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/** `limite` da lista: múltiplo de 10 (arredonda para cima) até o teto; ausente ou estranho volta a 10. */
export function lerLimite(v: string | string[] | undefined, teto: number = LIMITE_MAXIMO_LISTA): number {
  const n = Number(primeiro(v));
  if (!Number.isFinite(n) || n < 1) return LIMITE_PADRAO;
  return Math.min(Math.ceil(n / LIMITE_PADRAO) * LIMITE_PADRAO, teto);
}

/** Filtros da lista dos leitores: `f` = `igreja` ou o id de um ministério; `q` = busca no título; `limite`. */
export function lerFiltrosDaLista(busca: {
  f?: string | string[];
  q?: string | string[];
  limite?: string | string[];
}): { filtro: FiltroLista; busca: string; limite: number } {
  const f = primeiro(busca.f)?.trim();
  let filtro: FiltroLista = { tipo: "todos" };
  if (f === "igreja") filtro = { tipo: "igreja" };
  else if (f && UUID.test(f)) filtro = { tipo: "ministerio", id: f.toLowerCase() };
  const q = (primeiro(busca.q) ?? "").trim().slice(0, MAX_BUSCA);
  return { filtro, busca: q, limite: lerLimite(busca.limite) };
}

export type FiltroEscopoGestao = { tipo: "todos" } | { tipo: "geral" } | { tipo: "ministerio"; id: string };
export type SituacaoGestao = "rascunho" | "publicado" | "arquivado";
const SITUACOES: readonly SituacaoGestao[] = ["rascunho", "publicado", "arquivado"];

/** Filtros da tela "Gerenciar estudos": `escopo` (`geral` ou id) e `situacao`, combináveis, e `limite`. */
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
  return { escopo, situacao, limite: lerLimite(busca.limite, LIMITE_MAXIMO_GESTAO) };
}
