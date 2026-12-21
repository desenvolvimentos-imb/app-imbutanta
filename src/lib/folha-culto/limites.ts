export const LIMITES_DA_ORDEM = {
  momentos: 40,
  titulo: 80,
  observacao: 600,
  responsavel: 100,
  duracaoMinima: 1,
  duracaoMaxima: 600,
} as const;

// char_length no PostgreSQL conta pontos de código, inclusive os que ocupam duas unidades UTF-16.
export const contarCaracteres = (texto: string) => Array.from(texto).length;
