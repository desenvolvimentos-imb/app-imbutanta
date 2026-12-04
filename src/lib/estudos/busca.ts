// Busca por título sem diferenciar maiúsculas nem acentos (RF-017, E18).
//
// O banco guarda `estudos.titulo_busca = lower(translate(titulo, <com acento>, <sem acento>))` e a busca
// compara o que a pessoa digitou, normalizado AQUI do mesmo jeito. As duas tabelas de letras precisam ser
// idênticas ao `translate` da migração 20261204120001 (risco R9): `tests/unit/busca-estudos.test.ts` e
// `supabase/tests/103_busca_e_visao_estudos.test.sql` repetem os mesmos pares de títulos para pegar divergência.

export const LETRAS_COM_ACENTO = "áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ";
export const LETRAS_SEM_ACENTO = "aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN";

const MAPA = new Map([...LETRAS_COM_ACENTO].map((letra, i) => [letra, [...LETRAS_SEM_ACENTO][i]] as const));

/** Minúsculas e sem acento, com espaços das pontas aparados e espaços repetidos juntados. */
export function normalizarBusca(texto: string): string {
  // NFC primeiro: "c" + cedilha solta (como alguns teclados mandam) vira a letra "ç" da tabela.
  const semAcento = [...texto.normalize("NFC")].map((letra) => MAPA.get(letra) ?? letra).join("");
  return semAcento.toLowerCase().replace(/\s+/g, " ").trim();
}

/** `%`, `_` e `\` valem como letras comuns num `like` (a barra invertida é o escape padrão do Postgres). */
export function escaparCuringas(texto: string): string {
  return texto.replace(/[\\%_]/g, (c) => `\\${c}`);
}
