// IMPORTAÇÃO DO CORPUS PARA O SUPABASE LOCAL (feature 030, ADR 0043). Núcleo PURO e testável: confere o digest, valida a estrutura e devolve as linhas
// para gravar. Não contém texto bíblico, não baixa nada e não grava sozinho.
//
// BLIVRE (versão de entrega): licença CC BY 3.0 BR, fonte VPL (`bliv-tr_vpl.txt`, um versículo por linha: `GEN 1:1 texto`). Não exige autorização escrita;
// exige o digest fixado e o crédito na tela. NVI e NTLH (extensões futuras, ADR 0042): GATE G-NVI-NTLH, fail-closed — sem arquivo de autorização válido
// (licença escrita do titular) nada é lido nem gravado; a MIT do repositório de origem e o link do release NÃO valem como autorização.
// O repositório de código é público: o arquivo real vive em `dados-locais/biblia/` (ignorado pelo Git) e nunca é copiado para o Git.
import { createHash } from "node:crypto";
import { LIVROS } from "../../src/lib/biblia/catalogo";

/** BLIVRE TR (ADR 0043): release oficial `blivre/BibliaLivre` 2018.2.0, commit a386942. Digests medidos em 2026-12-19. */
export const BLIVRE = {
  versao: "blivre-2018-tr",
  revisao: "2018.2.0-tr",
  arquivoZip: "bliv-tr_vpl.zip",
  arquivoTexto: "bliv-tr_vpl.txt",
  urlZip: "https://github.com/blivre/BibliaLivre/releases/download/2018.2.0/bliv-tr_vpl.zip",
  sha256Zip: "af8d9876919c4ca67195b8d8adcb9998a63f25ea4509750574ab6a7eedb9e2f1",
  sha256Texto: "43e41dc7a979c2f668fce941d10c2ecd564912a3a02554706f78d66602248d52",
  versiculosEsperados: 31102,
} as const;

/** Extensões futuras SOB PERMISSÃO dos titulares: digests dos assets do release `damarals/biblias` v1.0.0 (commit 154a2fd, 2026-06-12), ADR 0042. */
export const VERSOES_SOB_PERMISSAO = {
  nvi: {
    versao: "nvi",
    nome: "Nova Versão Internacional",
    titular: "Biblica",
    arquivo: "NVI.json",
    sha256: "cdb6561abaf060002334b4b2ab00bbd8a1f448cfc25ee167490bc0cc3e879628",
  },
  ntlh: {
    versao: "ntlh",
    nome: "Nova Tradução na Linguagem de Hoje",
    titular: "Sociedade Bíblica do Brasil (SBB)",
    arquivo: "NTLH.json",
    sha256: "189f042fb52e41a5b92e6428defb1aae0a33a14571c0e9c0cf1085096af18b34",
  },
} as const;
export type VersaoSobPermissao = keyof typeof VERSOES_SOB_PERMISSAO;
export type RegistroDeVersoes = Readonly<Record<string, { versao: string; titular: string; sha256: string }>>;

export const ESCOPO_EXIGIDO = "texto-integral-em-aplicativo";
export const LIMITE_TEXTO = 5000;

export type Autorizacao = {
  versao: string;
  /** Quem detém os direitos (deve ser o titular da versão). */
  titular: string;
  /** Referência ao comprovante da licença escrita (número/identificação do documento); o documento fica fora do Git. */
  licenca_escrita: string;
  /** Escopo concedido; precisa conter `texto-integral-em-aplicativo`. */
  escopos: string[];
  concedida_em: string;
  /** Quem registrou (mantenedor). */
  registrado_por: string;
  /** Digest do arquivo autorizado; precisa ser o do release registrado. */
  sha256: string;
};

export const sha256De = (conteudo: string | Uint8Array): string => createHash("sha256").update(conteudo).digest("hex");

/** Confere a autorização contra a versão e o arquivo. Lista de problemas vazia = liberado. Nunca devolve texto do arquivo. */
export function verificarAutorizacao(autorizacao: unknown, versao: string, sha256Arquivo: string, registro: RegistroDeVersoes = VERSOES_SOB_PERMISSAO): string[] {
  const alvo = registro[versao];
  if (!alvo) return [`versão desconhecida: ${versao} (só NVI e NTLH passam por este gate; a BLIVRE entra por importarBlivreVpl)`];
  const a = autorizacao as Partial<Autorizacao> | null | undefined;
  if (!a || typeof a !== "object") return ["autorização ausente ou inválida: sem licença escrita do titular nada é importado"];
  const p: string[] = [];
  if (a.versao !== versao) p.push("autorização é de outra versão");
  if (a.titular !== alvo.titular) p.push(`titular precisa ser ${alvo.titular}`);
  if (typeof a.licenca_escrita !== "string" || a.licenca_escrita.trim().length < 3) p.push("falta a referência da licença escrita do titular");
  if (/\bmit\b/i.test(String(a.licenca_escrita ?? ""))) p.push("a licença MIT do repositório de origem não autoriza os textos");
  if (!Array.isArray(a.escopos) || !a.escopos.includes(ESCOPO_EXIGIDO)) p.push(`o escopo concedido precisa incluir ${ESCOPO_EXIGIDO}`);
  if (typeof a.concedida_em !== "string" || Number.isNaN(Date.parse(a.concedida_em))) p.push("data da concessão inválida");
  if (typeof a.registrado_por !== "string" || !a.registrado_por.trim()) p.push("falta quem registrou");
  if (a.sha256 !== alvo.sha256) p.push("o digest da autorização não é o do release registrado");
  if (sha256Arquivo !== alvo.sha256) p.push("o arquivo não é o asset registrado (SHA-256 diferente)");
  return p;
}

export type LinhaDeVersiculo = { versao: string; revisao: string; livro: string; capitulo: number; numero: number; texto: string };
export type Estrutura = { esquema: 1; livros: { livro: string; capitulos: { capitulo: number; numeros: number[] }[] }[] };

export type OpcoesDeAnalise = { versao: string; revisao: string; /** 66 por padrão; testes com fixtures usam menos. */ livrosEsperados?: number };

/** Converte o JSON de origem em linhas e estrutura; fail-closed em qualquer desvio de formato. */
export function analisarCorpus(json: unknown, o: OpcoesDeAnalise): { ok: true; linhas: LinhaDeVersiculo[]; estrutura: Estrutura } | { ok: false; problemas: string[] } {
  const esperados = o.livrosEsperados ?? LIVROS.length;
  if (!Array.isArray(json)) return { ok: false, problemas: ["formato: esperado uma lista de livros"] };
  if (json.length !== esperados) return { ok: false, problemas: [`formato: ${json.length} livros, esperado ${esperados}`] };
  const problemas: string[] = [];
  const linhas: LinhaDeVersiculo[] = [];
  const livros: Estrutura["livros"] = [];
  json.forEach((l, i) => {
    const id = LIVROS[i]?.id;
    const livro = l as { chapters?: unknown };
    if (!id || !l || typeof l !== "object" || !Array.isArray(livro.chapters) || livro.chapters.length === 0) {
      problemas.push(`livro ${i + 1}: formato inválido`);
      return;
    }
    const capitulos: Estrutura["livros"][number]["capitulos"] = [];
    livro.chapters.forEach((c, ci) => {
      if (!Array.isArray(c) || c.length === 0 || c.length > 999 || ci + 1 > 999) return void problemas.push(`${id} ${ci + 1}: capítulo inválido`);
      const numeros: number[] = [];
      c.forEach((t, vi) => {
        if (typeof t !== "string" || t.trim() === "" || t.length > LIMITE_TEXTO) return void problemas.push(`${id} ${ci + 1}:${vi + 1}: versículo inválido`);
        numeros.push(vi + 1);
        linhas.push({ versao: o.versao, revisao: o.revisao, livro: id, capitulo: ci + 1, numero: vi + 1, texto: t });
      });
      capitulos.push({ capitulo: ci + 1, numeros });
    });
    livros.push({ livro: id, capitulos });
  });
  return problemas.length > 0 ? { ok: false, problemas: problemas.slice(0, 20) } : { ok: true, linhas, estrutura: { esquema: 1, livros } };
}

export type Gravador = {
  /** Remove o que já existe desta versão/revisão (reimportação idempotente) e grava as linhas, em lotes, tudo ou nada quando possível. */
  substituir(versao: string, revisao: string, linhas: readonly LinhaDeVersiculo[]): Promise<void>;
};

export type EntradaDaImportacao = {
  versao: string;
  revisao: string;
  /** Conteúdo do arquivo de origem (texto do JSON). */
  conteudo: string;
  autorizacao: unknown;
  gravador: Gravador;
  /** Só validar e contar, sem gravar. */
  seco?: boolean;
  livrosEsperados?: number;
  /** Só para testes com versões fictícias; o padrão é o registro real (NVI e NTLH, sob permissão). */
  registro?: RegistroDeVersoes;
};

export type ResultadoDaImportacao =
  | { ok: true; versiculos: number; estrutura: Estrutura; gravado: boolean }
  | { ok: false; etapa: "autorizacao" | "formato"; problemas: string[] };

/** O gate vem ANTES de qualquer leitura do conteúdo: sem autorização válida o JSON nem é interpretado. */
export async function importarCorpus(e: EntradaDaImportacao): Promise<ResultadoDaImportacao> {
  const barreira = verificarAutorizacao(e.autorizacao, e.versao, sha256De(e.conteudo), e.registro);
  if (barreira.length > 0) return { ok: false, etapa: "autorizacao", problemas: barreira };
  let json: unknown;
  try {
    json = JSON.parse(e.conteudo);
  } catch {
    return { ok: false, etapa: "formato", problemas: ["o arquivo não é JSON válido"] };
  }
  const r = analisarCorpus(json, { versao: e.versao, revisao: e.revisao, livrosEsperados: e.livrosEsperados });
  if (!r.ok) return { ok: false, etapa: "formato", problemas: r.problemas };
  if (!e.seco) await e.gravador.substituir(e.versao, e.revisao, r.linhas);
  return { ok: true, versiculos: r.linhas.length, estrutura: r.estrutura, gravado: !e.seco };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// BLIVRE (VPL → linhas). Conversão de formato, sem alterar o conteúdo dos versículos (registrada no crédito: ADR 0043).

/** Códigos de livro do VPL na ordem canônica dos 66 livros (mesma de `LIVROS`). */
export const CODIGOS_VPL = [
  "GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA", "1KI", "2KI", "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO", "ECC", "SOL",
  "ISA", "JER", "LAM", "EZE", "DAN", "HOS", "JOE", "AMO", "OBA", "JON", "MIC", "NAH", "HAB", "ZEP", "HAG", "ZEC", "MAL", "MAT", "MAR", "LUK", "JOH", "ACT",
  "ROM", "1CO", "2CO", "GAL", "EPH", "PHI", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAM", "1PE", "2PE", "1JO", "2JO", "3JO", "JUD", "REV",
] as const;

const LINHA_VPL = /^([0-9A-Z]{3}) (\d{1,3}):(\d{1,3}) (.+)$/;

export type OpcoesVpl = { versao: string; revisao: string; /** 31102 por padrão (BLIVRE TR); testes com fixtures usam menos. */ versiculosEsperados?: number; codigos?: readonly string[] };

/** Converte o `.txt` VPL em linhas e estrutura. Fail-closed: livro fora de ordem, número repetido, lacuna de capítulo ou linha fora do padrão param tudo. */
export function analisarVpl(texto: string, o: OpcoesVpl): { ok: true; linhas: LinhaDeVersiculo[]; estrutura: Estrutura } | { ok: false; problemas: string[] } {
  const codigos = o.codigos ?? CODIGOS_VPL;
  const esperados = o.versiculosEsperados ?? BLIVRE.versiculosEsperados;
  const problemas: string[] = [];
  const linhas: LinhaDeVersiculo[] = [];
  const livros: Estrutura["livros"] = [];
  let atual: { codigo: string; id: string; capitulos: { capitulo: number; numeros: number[] }[] } | null = null;
  let indice = -1;
  const fonte = texto.replace(/^\uFEFF/, "").split(/\r?\n/);
  if (fonte[fonte.length - 1] === "") fonte.pop();
  fonte.forEach((bruta, n) => {
    const m = LINHA_VPL.exec(bruta);
    if (!m) return void (problemas.length < 20 && problemas.push(`linha ${n + 1}: formato inválido`));
    const [, codigo, cap, ver] = m;
    const capitulo = Number(cap);
    const numero = Number(ver);
    const t = m[4].trim();
    if (t === "" || t.length > LIMITE_TEXTO) return void (problemas.length < 20 && problemas.push(`linha ${n + 1}: texto inválido`));
    if (!atual || atual.codigo !== codigo) {
      indice += 1;
      if (codigos[indice] !== codigo || !LIVROS[indice]) return void (problemas.length < 20 && problemas.push(`linha ${n + 1}: livro fora da ordem canônica`));
      atual = { codigo, id: LIVROS[indice].id, capitulos: [] };
      livros.push({ livro: atual.id, capitulos: atual.capitulos });
    }
    let c = atual.capitulos[atual.capitulos.length - 1];
    if (!c || c.capitulo !== capitulo) {
      if (capitulo !== (c?.capitulo ?? 0) + 1) return void (problemas.length < 20 && problemas.push(`linha ${n + 1}: capítulo fora de sequência`));
      c = { capitulo, numeros: [] };
      atual.capitulos.push(c);
    }
    if (numero <= (c.numeros[c.numeros.length - 1] ?? 0)) return void (problemas.length < 20 && problemas.push(`linha ${n + 1}: versículo repetido ou fora de ordem`));
    c.numeros.push(numero);
    linhas.push({ versao: o.versao, revisao: o.revisao, livro: atual.id, capitulo, numero, texto: t });
  });
  if (problemas.length === 0 && livros.length !== codigos.length) problemas.push(`${livros.length} livros, esperado ${codigos.length}`);
  if (problemas.length === 0 && linhas.length !== esperados) problemas.push(`${linhas.length} versículos, esperado ${esperados}`);
  return problemas.length > 0 ? { ok: false, problemas } : { ok: true, linhas, estrutura: { esquema: 1, livros } };
}

export type EntradaBlivre = {
  /** Conteúdo do `.txt` VPL já extraído do zip. */
  conteudo: string;
  gravador: Gravador;
  seco?: boolean;
  /** Só para testes com fixtures fictícias. */
  versao?: string;
  revisao?: string;
  sha256Esperado?: string;
  versiculosEsperados?: number;
  codigos?: readonly string[];
};

/** BLIVRE (CC BY 3.0 BR): sem gate de autorização escrita, mas só aceita o arquivo cujo SHA-256 está fixado. */
export async function importarBlivreVpl(e: EntradaBlivre): Promise<ResultadoDaImportacao> {
  const esperado = e.sha256Esperado ?? BLIVRE.sha256Texto;
  if (sha256De(e.conteudo) !== esperado) return { ok: false, etapa: "autorizacao", problemas: ["o arquivo não é o asset registrado da BLIVRE (SHA-256 diferente)"] };
  const versao = e.versao ?? BLIVRE.versao;
  const revisao = e.revisao ?? BLIVRE.revisao;
  const r = analisarVpl(e.conteudo, { versao, revisao, versiculosEsperados: e.versiculosEsperados, codigos: e.codigos });
  if (!r.ok) return { ok: false, etapa: "formato", problemas: r.problemas };
  if (!e.seco) await e.gravador.substituir(versao, revisao, r.linhas);
  return { ok: true, versiculos: r.linhas.length, estrutura: r.estrutura, gravado: !e.seco };
}

/**
 * SQL de importação para OUTROS ambientes (T074), gerado em arquivo local para um OPERADOR aplicar com `psql` e a credencial dele. Nenhuma credencial entra
 * aqui e nada é enviado: é só texto. Transação única, reimportação idempotente (apaga a revisão e grava de novo), em `COPY ... FROM stdin` (tabela privada,
 * só o dono do banco/`service_role` escrevem). Campos escapados pelo formato texto do COPY.
 */
export function gerarSqlDeImportacao(versao: string, revisao: string, linhas: readonly LinhaDeVersiculo[]): string {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(versao) || !/^[A-Za-z0-9._-]{1,40}$/.test(revisao)) throw new Error("versão ou revisão inválida");
  const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
  const corpo = linhas.map((l) => [l.versao, l.revisao, l.livro, l.capitulo, l.numero, esc(l.texto)].join("\t")).join("\n");
  return [
    `-- Importação da versão ${versao}/${revisao} (${linhas.length} versículos). GERADO por scripts/biblia/importar-supabase.ts --exportar-sql. NÃO versionar.`,
    "begin;",
    `delete from public.biblia_versiculos where versao = '${versao}' and revisao = '${revisao}';`,
    "copy public.biblia_versiculos (versao, revisao, livro, capitulo, numero, texto) from stdin;",
    corpo,
    "\\.",
    `do $$ begin if (select count(*) from public.biblia_versiculos where versao = '${versao}' and revisao = '${revisao}') <> ${linhas.length} then raise exception 'contagem_inesperada'; end if; end $$;`,
    "commit;",
    "",
  ].join("\n");
}
