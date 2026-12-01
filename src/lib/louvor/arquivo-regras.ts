// ARQUIVO DE REGRAS (006, contracts/arquivo-regras.md): o JSON usado para EXPORTAR as regras a uma IA externa e
// IMPORTÁ-LAS de volta. Puro (sem banco nem rede): o app nunca chama uma IA; o líder faz a ponte.
//
// O arquivo só tem regras genéricas (códigos, tipos, classificação, parâmetros, ordem, ativa, observação).
// Nenhum campo para dados de pessoas existe, e QUALQUER campo desconhecido é recusado em todos os níveis,
// para que uma IA não consiga introduzi-los sem o líder perceber. A observação é conferida contra os nomes
// dos participantes. A validação do conteúdo usa o mesmo catálogo e o mesmo validador do formulário.
import { type ContextoDeValidacao, type ErroDeRegra, validarConjunto } from "./conjunto-regras";
import { chaveDaRegra, descritorOuNulo, normalizarParametros } from "./tipos-regra";
import type { ClassificacaoRegra, RegraDoConjunto, TipoRegra } from "./tipos";

export const NOME_DO_FORMATO = "regras-escala-louvor";
export const VERSAO_DO_FORMATO = 1;
/** Tamanho máximo do texto de um arquivo importado. */
export const TAMANHO_MAXIMO_EM_BYTES = 100 * 1024;

export type RegraDoArquivo = {
  codigo: string;
  tipo: TipoRegra;
  classificacao: ClassificacaoRegra;
  parametros: Record<string, unknown>;
  ordem: number;
  ativa: boolean;
  observacao: string | null;
};

export type ArquivoDeRegras = { formato: string; versao_formato: number; regras: RegraDoArquivo[] };

// ===== Exportação =====

/**
 * O conjunto no formato do arquivo: por ordem e código, com os parâmetros COMPLETOS (os padrões do catálogo
 * são escritos, para o arquivo nunca depender de padrão implícito) e sem nada além dos campos do formato.
 */
export function exportarConjunto(regras: RegraDoConjunto[]): ArquivoDeRegras {
  const ordenadas = [...regras].sort((a, b) => a.ordem - b.ordem || (a.codigo < b.codigo ? -1 : 1));
  return {
    formato: NOME_DO_FORMATO,
    versao_formato: VERSAO_DO_FORMATO,
    regras: ordenadas.map((r) => {
      const d = descritorOuNulo(r);
      return {
        codigo: r.codigo, tipo: r.tipo, classificacao: r.classificacao,
        parametros: d ? normalizarParametros(d, r.parametros, r.classificacao) : r.parametros,
        ordem: r.ordem, ativa: r.ativa, observacao: r.observacao,
      };
    }),
  };
}

/** O arquivo como texto (UTF-8, recuo de 2 espaços). */
export const arquivoEmTexto = (arquivo: ArquivoDeRegras): string => `${JSON.stringify(arquivo, null, 2)}\n`;

// ===== Entrada =====

const DICA_JSON = "Copie só o trecho que começa em { e termina em }.";

/**
 * Prepara o texto colado ou lido de um arquivo: tira os espaços das pontas e, se o texto vier inteiro dentro de uma
 * cerca de código de Markdown (as IAs costumam devolver assim), usa só o conteúdo dela. Recusa vazio e texto grande.
 */
export function extrairTexto(bruto: string): { ok: true; texto: string } | { ok: false; erro: string } {
  const texto = bruto.trim();
  if (texto === "") return { ok: false, erro: "O arquivo está vazio." };
  if (new TextEncoder().encode(texto).length > TAMANHO_MAXIMO_EM_BYTES) {
    return { ok: false, erro: `O arquivo é grande demais (máximo ${TAMANHO_MAXIMO_EM_BYTES / 1024} KB).` };
  }
  const cerca = /^```[a-zA-Z]*\s*\n([\s\S]*?)\n?```$/.exec(texto);
  return { ok: true, texto: cerca ? cerca[1].trim() : texto };
}

export type ContextoDeImportacao = ContextoDeValidacao & {
  /** O conjunto com que o arquivo será comparado: a versão em edição ou, sem ela, a vigente. */
  base: RegraDoConjunto[];
  /** A versão vigente: dela vem, por código, a marca de regra essencial. */
  vigente: RegraDoConjunto[];
  /** Todo código já usado em QUALQUER versão do ministério (um código novo precisa ser inédito). */
  codigosJaUsados: string[];
};

export type ResultadoDaValidacao =
  | { ok: true; regras: RegraDoConjunto[] }
  | { ok: false; erros: ErroDeRegra[] };

const CAMPOS_DO_ARQUIVO = ["formato", "versao_formato", "regras"];
const CAMPOS_DA_REGRA = ["codigo", "tipo", "classificacao", "parametros", "ordem", "ativa", "observacao"];

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const erroDoArquivo = (mensagem: string): ErroDeRegra => ({ codigo: null, campo: null, mensagem });
const erroDaRegra = (codigo: string, campo: string | null, texto: string): ErroDeRegra =>
  ({ codigo, campo, mensagem: `Regra “${codigo}”${campo ? `, campo “${campo}”` : ""}: ${texto}` });

/**
 * Valida o texto de um arquivo de regras e, se estiver tudo certo, devolve o conjunto FINAL: as regras do arquivo
 * (parâmetros normalizados, `essencial` herdada por código da vigente) mais as regras da base que o arquivo não traz,
 * como DESATIVADAS (uma regra ausente não some). Todos os problemas vêm de uma vez, em português, cada um com a regra e
 * o campo; um arquivo com problemas não é importado.
 */
export function validarArquivo(bruto: string, contexto: ContextoDeImportacao): ResultadoDaValidacao {
  const preparado = extrairTexto(bruto);
  if (!preparado.ok) return { ok: false, erros: [erroDoArquivo(preparado.erro)] };

  let lido: unknown;
  try {
    lido = JSON.parse(preparado.texto);
  } catch {
    return { ok: false, erros: [erroDoArquivo(`O texto não é um arquivo de regras válido. ${DICA_JSON}`)] };
  }
  if (!ehObjeto(lido)) return { ok: false, erros: [erroDoArquivo(`O texto não é um arquivo de regras válido. ${DICA_JSON}`)] };

  const erros: ErroDeRegra[] = [];
  for (const campo of Object.keys(lido)) {
    if (!CAMPOS_DO_ARQUIVO.includes(campo)) erros.push(erroDoArquivo(`O arquivo tem o campo “${campo}”, que não existe no arquivo de regras.`));
  }
  if (lido.formato !== NOME_DO_FORMATO) {
    erros.push(erroDoArquivo("Este arquivo não parece ser um arquivo de regras do Louvor."));
  }
  if (typeof lido.versao_formato !== "number" || !Number.isInteger(lido.versao_formato) || lido.versao_formato < 1) {
    erros.push(erroDoArquivo("O arquivo não informa a versão do formato (um número inteiro, hoje 1)."));
  } else if (lido.versao_formato > VERSAO_DO_FORMATO) {
    erros.push(erroDoArquivo(`Este arquivo foi feito para uma versão mais nova do formato (${lido.versao_formato}).`));
  }
  if (!Array.isArray(lido.regras)) {
    erros.push(erroDoArquivo("O arquivo não traz a lista de regras."));
    return { ok: false, erros };
  }
  if (lido.regras.length === 0) erros.push(erroDoArquivo("O arquivo não tem nenhuma regra."));

  // Cada regra: campos conhecidos e tipos básicos; depois vira candidata ao conjunto
  const candidatas: RegraDoConjunto[] = [];
  lido.regras.forEach((item, i) => {
    if (!ehObjeto(item)) {
      erros.push(erroDoArquivo(`A regra número ${i + 1} do arquivo não é um objeto.`));
      return;
    }
    const codigo = typeof item.codigo === "string" ? item.codigo : `#${i + 1}`;
    let valida = true;
    for (const campo of Object.keys(item)) {
      if (!CAMPOS_DA_REGRA.includes(campo)) { erros.push(erroDaRegra(codigo, null, `o campo “${campo}” não existe no arquivo de regras.`)); valida = false; }
    }
    for (const campo of CAMPOS_DA_REGRA.filter((c) => c !== "observacao")) {
      if (item[campo] === undefined) { erros.push(erroDaRegra(codigo, null, `falta o campo “${campo}”.`)); valida = false; }
    }
    if (typeof item.codigo !== "string") { erros.push(erroDoArquivo(`A regra número ${i + 1} não tem um código em texto.`)); valida = false; }
    if (item.tipo !== undefined && typeof item.tipo !== "string") { erros.push(erroDaRegra(codigo, null, "o tipo deve ser um texto.")); valida = false; }
    if (item.classificacao !== undefined && item.classificacao !== "obrigatoria" && item.classificacao !== "preferencia") {
      erros.push(erroDaRegra(codigo, "Classificação", "use “obrigatoria” ou “preferencia”.")); valida = false;
    }
    if (item.parametros !== undefined && !ehObjeto(item.parametros)) { erros.push(erroDaRegra(codigo, null, "os parâmetros devem ser um objeto.")); valida = false; }
    if (item.ordem !== undefined && (typeof item.ordem !== "number" || !Number.isInteger(item.ordem) || item.ordem < 1)) {
      erros.push(erroDaRegra(codigo, "Ordem", "informe um número inteiro a partir de 1.")); valida = false;
    }
    if (item.ativa !== undefined && typeof item.ativa !== "boolean") { erros.push(erroDaRegra(codigo, "Ativa", "use true ou false.")); valida = false; }
    if (item.observacao !== undefined && item.observacao !== null && typeof item.observacao !== "string") {
      erros.push(erroDaRegra(codigo, "Observação", "deve ser um texto ou null.")); valida = false;
    }
    if (!valida) return;
    candidatas.push({
      codigo: item.codigo as string, tipo: item.tipo as TipoRegra, classificacao: item.classificacao as ClassificacaoRegra,
      parametros: item.parametros as Record<string, unknown>, ordem: item.ordem as number, ativa: item.ativa as boolean,
      observacao: (item.observacao as string | null | undefined) ?? null, essencial: false, revisao: 0,
    });
  });
  if (erros.length > 0) return { ok: false, erros };

  // Códigos: inéditos nas outras versões; regra que já existe não troca de tipo
  const daBase = new Map(contexto.base.map((r) => [r.codigo, r]));
  const essenciaisDaVigente = new Set(contexto.vigente.filter((r) => r.essencial).map((r) => r.codigo));
  const jaUsados = new Set(contexto.codigosJaUsados);
  for (const r of candidatas) {
    const existente = daBase.get(r.codigo);
    if (existente) {
      if (chaveDaRegra(existente) !== chaveDaRegra(r) && descritorOuNulo(r)) erros.push(erroDaRegra(r.codigo, null, "o tipo não pode mudar."));
    } else if (jaUsados.has(r.codigo)) {
      erros.push(erroDaRegra(r.codigo, null, "este código já foi usado em outra versão e não pode ser reaproveitado. Use um código novo."));
    }
  }
  if (erros.length > 0) return { ok: false, erros };

  // Conjunto final: as regras do arquivo + as da base que o arquivo não traz, desativadas (nunca somem)
  const noArquivo = new Set(candidatas.map((r) => r.codigo));
  const finais: RegraDoConjunto[] = [
    ...candidatas.map((r) => ({ ...r, essencial: essenciaisDaVigente.has(r.codigo) })),
    ...contexto.base.filter((r) => !noArquivo.has(r.codigo)).map((r) => ({ ...r, ativa: false })),
  ];
  const errosDoConjunto = validarConjunto(finais, contexto);
  // Essencial ausente do arquivo: a mensagem do conjunto diz "não está no conjunto"; aqui o líder precisa saber que é do arquivo
  const ajustados = errosDoConjunto.map((e) => (e.codigo !== null && !noArquivo.has(e.codigo) && /essencial/.test(e.mensagem)
    ? { ...e, mensagem: `A regra essencial “${e.codigo}” não está no arquivo ou está desativada.` } : e));
  if (ajustados.length > 0) return { ok: false, erros: ajustados };

  return {
    ok: true,
    regras: finais.map((r) => {
      const d = descritorOuNulo(r);
      return d ? { ...r, parametros: normalizarParametros(d, r.parametros, r.classificacao) } : r;
    }),
  };
}

