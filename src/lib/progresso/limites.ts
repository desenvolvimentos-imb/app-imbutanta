// Limites do progresso dos estudos (feature 017). O banco é quem decide (`limiar_totais_conclusao()`); este número só serve para a tela
// explicar a regra e para o teste conferir que os dois lados concordam (tests/integration/progresso-limiar.test.ts).

/** Com menos pessoas com acesso do que isto, a liderança NÃO vê total nenhum: não dá para deduzir quem concluiu. */
export const LIMIAR_TOTAIS = 5;
