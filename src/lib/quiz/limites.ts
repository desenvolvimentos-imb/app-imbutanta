// Limites do quiz. Cada número também existe no banco como restrição de tabela (migração 20261205120001) e a
// `limites-quiz.test.ts` confere que os dois lados batem: mudou aqui, muda lá (risco R3 do plano).
// MIN_PESSOAS_RESUMO é repetido em `resumo_quiz` (migração do resumo).

/** Perguntas por quiz (RF-003). */
export const MAX_PERGUNTAS = 20;
/** Alternativas por pergunta (RF-003): de 2 a 5. */
export const MIN_ALTERNATIVAS = 2;
export const MAX_ALTERNATIVAS = 5;
/** Tamanhos de texto, em caracteres. */
export const MAX_ENUNCIADO = 300;
export const MAX_ALTERNATIVA = 150;
export const MAX_EXPLICACAO = 500;
/** Pessoas necessárias para o resumo mostrar números (RF-032): abaixo disso ninguém pode ser identificado. */
export const MIN_PESSOAS_RESUMO = 3;
