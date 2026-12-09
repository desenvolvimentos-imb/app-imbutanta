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

// Imagens do quiz (feature 016). Os mesmos números existem no banco (migração 20261210120001 e `salvar_quiz`):
// a `limites-quiz.test.ts` confere os dois lados.
/** Imagens por quiz, somando as das perguntas e as das alternativas (cada pergunta e cada alternativa tem no máximo uma). */
export const MAX_IMAGENS_QUIZ = 30;
/** Descrição da imagem (texto alternativo), em caracteres. */
export const MAX_DESCRICAO_IMAGEM = 150;
/** Tetos da imagem JÁ reduzida: leitura 500 KB e miniatura 60 KB. */
export const MAX_BYTES_IMAGEM_QUIZ = 512000;
export const MAX_BYTES_MINIATURA_QUIZ = 61440;
