// RECONHECIMENTO DE REFERÊNCIAS (feature 030): acha "João 3.16", "Jo 3:16-18", "Rm 8.1-4; 12.1", "Is 53" no texto e valida
// contra o catálogo. Puro, determinístico e LINEAR (varre o texto uma vez, sem expressões regulares com retrocesso ilimitado).
// Gramática e tabela de exemplos: specs/030-biblia-no-app/contracts/referencias-e-interface.md.
//
// Decisões: tolerância só da lista fechada (caixa e acentos; abreviações enumeradas em `catalogo.ts`); abreviações que coincidem
// com palavras comuns exigem inicial maiúscula; livro e capítulo precisam de espaço entre si ("Mc2" é texto comum); referência
// só vira link se ao menos um trecho existir em alguma versão publicada. O texto deve estar em NFC (como vem dos formulários):
// os offsets são índices UTF-16 do texto ORIGINAL.
import { AMBIGUOS, EXATOS, LIVROS, nomeDoLivro, type Catalogo } from "./catalogo";
import { LIMITES, type ReferenciaPedida, type Trecho } from "./validacao";

export type OcorrenciaDeReferencia = {
  /** Offsets UTF-16 no texto original, intervalo semiaberto. */
  inicio: number;
  fim: number;
  texto: string;
  referencia: ReferenciaPedida;
};

// ─── Normalização 1:1 (mantém o tamanho, para os offsets valerem no texto original) ────────────────────────────────────

function baseDe(c: string): string {
  const sem = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return sem.length === 1 ? sem : c;
}
function minusculaDe(c: string): string {
  const m = c.toLowerCase();
  return m.length === 1 ? m : c;
}
const mapear = (t: string, f: (c: string) => string) => {
  let s = "";
  for (let i = 0; i < t.length; i++) s += f(t[i]);
  return s;
};
/** Minúsculas e sem acentos, com o mesmo comprimento do original. */
export const normalizar = (t: string): string => mapear(t, baseDe);

// ─── Índice de aliases ───────────────────────────────────────────────────────────────────────────────────────────────

type Alias = { chave: string; livro: string; ambiguo: boolean; exato: boolean };

function montarIndice(): Map<string, Alias[]> {
  const porPrimeira = new Map<string, Alias[]>();
  const vistos = new Set<string>();
  const registrar = (livro: string, bruto: string) => {
    const exato = EXATOS.has(bruto.toLowerCase());
    const base = (exato ? bruto.toLowerCase() : normalizar(bruto)).replace(/\s+/g, " ").trim();
    const variantes = new Set([base, base.replace(/^(\d) /, "$1")]); // "1 sm" e "1sm"
    for (const chave of variantes) {
      const id = `${exato ? "x" : "n"}|${chave}`;
      if (vistos.has(id)) continue;
      vistos.add(id);
      const entrada: Alias = { chave, livro, ambiguo: !exato && AMBIGUOS.has(chave), exato };
      const lista = porPrimeira.get(chave[0]) ?? [];
      lista.push(entrada);
      porPrimeira.set(chave[0], lista);
    }
  };
  for (const l of LIVROS) {
    registrar(l.id, l.nome);
    for (const a of l.aliases) registrar(l.id, a);
  }
  // Mais longo primeiro: "Cantares de Salomão" antes de "Ct"; "1 João" antes de "1".
  for (const lista of porPrimeira.values()) lista.sort((a, b) => b.chave.length - a.chave.length || Number(b.exato) - Number(a.exato));
  return porPrimeira;
}
let INDICE: Map<string, Alias[]> | null = null;
const indice = () => (INDICE ??= montarIndice());

// ─── Auxiliares de varredura ─────────────────────────────────────────────────────────────────────────────────────────

const ehLetraOuNumero = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(c);
const ehDigito = (c: string | undefined) => c !== undefined && c >= "0" && c <= "9";
const ehEspaco = (c: string | undefined) => c === " " || c === "\u00a0" || c === "\t";
/** Caracteres que, logo antes do livro, indicam pedaço de endereço, e-mail ou identificador. */
const PREFIXO_PROIBIDO = new Set(["/", "@", "_", "#", "&", "%", "=", "\\", "~", "+"]);

function pularEspacos(t: string, i: number): number {
  while (ehEspaco(t[i])) i++;
  return i;
}

/** Casa `chave` em `fonte` a partir de `i`, aceitando uma ou mais lacunas onde a chave tem um espaço. -1 se não casa. */
function casar(fonte: string, i: number, chave: string): number {
  let p = i;
  for (let k = 0; k < chave.length; k++) {
    if (chave[k] === " ") {
      if (!ehEspaco(fonte[p])) return -1;
      p = pularEspacos(fonte, p);
    } else {
      if (fonte[p] !== chave[k]) return -1;
      p++;
    }
  }
  return p;
}

function lerNumero(t: string, i: number): { valor: number; fim: number } | null {
  let p = i;
  while (ehDigito(t[p])) p++;
  const tamanho = p - i;
  if (tamanho === 0 || tamanho > 3) return null;
  const valor = Number(t.slice(i, p));
  return valor >= 1 && valor <= LIMITES.numeroMaximo ? { valor, fim: p } : null;
}

/** Lê "16" ou "16-18" a partir de `i`. Intervalo decrescente invalida (retorna `invalido`). */
function lerVersiculos(t: string, i: number): { inicio: number; fim?: number; ate: number } | "invalido" {
  const a = lerNumero(t, i);
  if (!a) return "invalido";
  let ate = a.fim;
  let fim: number | undefined;
  if (t[ate] === "-" && ehDigito(t[ate + 1])) {
    const b = lerNumero(t, ate + 1);
    if (!b || b.valor < a.valor) return "invalido";
    fim = b.valor;
    ate = b.fim;
  }
  // "3.16a" (parte do versículo) e afins não são reconhecidos: texto comum.
  if (ehLetraOuNumero(t[ate])) return "invalido";
  return { inicio: a.valor, fim, ate };
}

type Lido = { trecho: Trecho; ate: number };

/** Lê um trecho "3", "3.16", "3:16-18" a partir de `i`. `exigirVersiculo`: trecho herdado do mesmo livro. */
function lerTrecho(t: string, i: number, exigirVersiculo: boolean): Lido | null {
  const cap = lerNumero(t, i);
  if (!cap) return null;
  const sep = t[cap.fim];
  if ((sep === "." || sep === ":") && ehDigito(t[cap.fim + 1])) {
    const v = lerVersiculos(t, cap.fim + 1);
    if (v === "invalido") return null;
    const trecho: Trecho = { capitulo: cap.valor, inicio: v.inicio };
    if (v.fim !== undefined) trecho.fim = v.fim;
    return { trecho, ate: v.ate };
  }
  if (ehLetraOuNumero(t[cap.fim])) return null;
  if (exigirVersiculo) {
    // Capítulo inteiro herdado ("Is 53; 54") só se a frase termina ali; "Mt 5.3; 10 pessoas" não vira link.
    const q = pularEspacos(t, cap.fim);
    if (!(q >= t.length || ".,;:!?)]".includes(t[q]))) return null;
  }
  return { trecho: { capitulo: cap.valor }, ate: cap.fim };
}

/** Intervalos de endereços e e-mails, onde nada é reconhecido. */
export function intervalosDeEndereco(t: string): Array<[number, number]> {
  const r: Array<[number, number]> = [];
  const re = /(?:https?:\/\/|www\.)\S+|[^\s@]+@[^\s@]+\.[^\s@]+/giu;
  for (const m of t.matchAll(re)) r.push([m.index, m.index + m[0].length]);
  return r;
}

// ─── Detecção ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** Acha as referências do texto que existem no catálogo, em ordem e sem sobreposição. */
export function detectarReferencias(texto: string, catalogo: Catalogo): OcorrenciaDeReferencia[] {
  const norm = normalizar(texto);
  const baixa = mapear(texto, minusculaDe);
  const idx = indice();
  const enderecos = intervalosDeEndereco(texto);
  const saida: OcorrenciaDeReferencia[] = [];
  let e = 0;

  let i = 0;
  while (i < texto.length) {
    while (e < enderecos.length && enderecos[e][1] <= i) e++;
    if (e < enderecos.length && i >= enderecos[e][0]) {
      i = enderecos[e][1];
      continue;
    }
    const c = norm[i];
    const anterior = texto[i - 1];
    const candidatos = idx.get(c);
    if (!candidatos || ehLetraOuNumero(anterior) || (anterior !== undefined && PREFIXO_PROIBIDO.has(anterior))) {
      i++;
      continue;
    }
    const achada = tentarEm(texto, norm, baixa, i, candidatos, catalogo);
    if (achada) {
      saida.push(achada);
      i = achada.fim;
    } else {
      i++;
    }
  }
  return saida;
}

function tentarEm(
  texto: string,
  norm: string,
  baixa: string,
  i: number,
  candidatos: Alias[],
  catalogo: Catalogo,
): OcorrenciaDeReferencia | null {
  for (const a of candidatos) {
    const fim = casar(a.exato ? baixa : norm, i, a.chave);
    if (fim < 0 || ehLetraOuNumero(texto[fim])) continue;
    if (a.ambiguo && texto[i] !== texto[i].toUpperCase()) continue;
    // "Jó" (com acento) pertence ao livro de Jó, nunca a "Jo" (João), mesmo que Jó não exista no catálogo.
    if (!a.exato && EXATOS.has(baixa.slice(i, fim))) continue;
    let p = fim;
    if (texto[p] === "." && ehEspaco(texto[p + 1])) p++; // "Jo. 3.16"
    if (!ehEspaco(texto[p])) continue; // "Mc2" e "Jo3": livro e capítulo separados
    p = pularEspacos(texto, p);
    const primeiro = lerTrecho(texto, p, false);
    if (!primeiro || !valido(catalogo, a.livro, primeiro.trecho)) continue;

    const trechos: Trecho[] = [primeiro.trecho];
    let ate = primeiro.ate;
    // Grupo do mesmo livro: "; 12.1" herda o livro.
    while (trechos.length < LIMITES.trechosPorReferencia) {
      const q = pularEspacos(texto, ate);
      if (texto[q] !== ";") break;
      const seguinte = lerTrecho(texto, pularEspacos(texto, q + 1), true);
      if (!seguinte || !valido(catalogo, a.livro, seguinte.trecho)) break;
      if (seguinte.ate - i > LIMITES.caracteresPorReferencia) break;
      trechos.push(seguinte.trecho);
      ate = seguinte.ate;
    }
    if (ate - i > LIMITES.caracteresPorReferencia) continue;
    return { inicio: i, fim: ate, texto: texto.slice(i, ate), referencia: { livro: a.livro, trechos } };
  }
  return null;
}

const valido = (catalogo: Catalogo, livro: string, t: Trecho) => catalogo.existeEmAlguma(livro, t.capitulo, t.inicio, t.fim);

// ─── Formatação ─────────────────────────────────────────────────────────────────────────────────────────────────────

const formatarTrecho = (t: Trecho) =>
  t.inicio === undefined ? `${t.capitulo}` : t.fim === undefined || t.fim === t.inicio ? `${t.capitulo}.${t.inicio}` : `${t.capitulo}.${t.inicio}-${t.fim}`;

/** Texto legível canônico: "João 3.16-18" ou "Romanos 8.1-4; 12.1". */
export const formatarReferencia = (r: ReferenciaPedida): string =>
  `${nomeDoLivro(r.livro)} ${r.trechos.map(formatarTrecho).join("; ")}`;
