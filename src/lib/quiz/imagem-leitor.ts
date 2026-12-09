// Lógica PURA da imagem do quiz na tela do leitor (feature 016): o endereço da rota, o espaço reservado e quais imagens carregar.
// Sem React e sem navegador, para ser testada em Vitest. Nada aqui sabe qual alternativa é a correta (RF-023).
import type { ImagemDoQuiz, PerguntaParaResponder } from "@/lib/quiz/consultas";

/** O endereço da imagem pela rota de arquivo. `tentativa` > 0 muda o endereço para "tentar carregar de novo" (RF-015). */
export function urlDaImagem(estudoId: string, imagemId: string, tamanho: "leitura" | "miniatura", tentativa = 0): string {
  const base = `/estudos/${estudoId}/quiz/imagem/${imagemId}?t=${tamanho}`;
  return tentativa > 0 ? `${base}&r=${tentativa}` : base;
}

/**
 * O espaço reservado antes de a imagem chegar (RF-014): a proporção real da imagem, sem passar da largura da tela, sem esticar
 * (nunca maior que o arquivo) e sem passar de `alturaMaxima` da altura da janela, para pergunta e imagem caberem juntas no computador.
 */
export function estiloDoEspaco(imagem: Pick<ImagemDoQuiz, "largura" | "altura">, alturaMaximaVh = 55): {
  aspectRatio: string;
  maxWidth: string;
} {
  const proporcao = imagem.largura / imagem.altura;
  return {
    aspectRatio: `${imagem.largura} / ${imagem.altura}`,
    maxWidth: `min(${imagem.largura}px, 100%, calc(${alturaMaximaVh}vh * ${Number(proporcao.toFixed(4))}))`,
  };
}

/** Há alguma imagem na pergunta (no enunciado ou em uma alternativa)? */
export const perguntaTemImagem = (p: PerguntaParaResponder): boolean => !!p.imagem || p.alternativas.some((a) => !!a.imagem);

/** Os ids das imagens de uma pergunta (enunciado e alternativas), na ordem da tela. */
export function idsDasImagens(p: PerguntaParaResponder | undefined): string[] {
  if (!p) return [];
  return [...(p.imagem ? [p.imagem.id] : []), ...p.alternativas.flatMap((a) => (a.imagem ? [a.imagem.id] : []))];
}

/**
 * Quais perguntas têm as imagens PEDIDAS agora: só a que está na tela e a seguinte (RF-021). A seguinte é só pré-carregada, depois
 * de o texto da atual ser pintado.
 */
export function perguntasACarregar(indice: number, total: number): number[] {
  return [indice, indice + 1].filter((i) => i >= 0 && i < total);
}
