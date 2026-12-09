// Limites das trilhas de estudo (feature 019). O banco é quem decide (`limite_passos_trilha()`, `limite_trilhas_por_escopo()` e as restrições das
// tabelas); estes números só servem para a tela mostrar o limite e para o teste conferir que os dois lados concordam (tests/unit/trilhas-limites.test.ts).

/** Passos por trilha (RF-005). */
export const MAX_PASSOS = 30;
/** Trilhas por escopo: a igreja e cada ministério têm, cada um, até este número (todas as situações). */
export const MAX_TRILHAS_POR_ESCOPO = 20;
export const MAX_NOME = 80;
export const MAX_DESCRICAO = 300;
export const MAX_OBSERVACAO = 200;
/** Com menos pessoas com acesso do que isto, os totais não aparecem (o mesmo número da 017). */
export const LIMIAR_TOTAIS = 5;
