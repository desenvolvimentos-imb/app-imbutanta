// Imagens do quiz (feature 016): o preparo no NAVEGADOR e as conferências que o servidor repete. Reaproveita o que já existe para
// os estudos e informativos (`src/lib/informativos/imagem.ts`): confere o arquivo escolhido (tipo e tamanho), reduz para JPEG (lado
// maior 1280 px, alvo de 200 KB) e gera a miniatura (320 px, alvo de 40 KB). As funções puras são testadas em Vitest; só
// `prepararImagemQuiz` precisa do navegador.
import { conferirAssinaturaJpeg } from "@/lib/informativos/imagem";
import { reduzirCapa, MAX_BYTES_ORIGINAL, conferirArquivoOriginal } from "@/lib/estudos/imagem";
import { MAX_BYTES_IMAGEM_QUIZ, MAX_BYTES_MINIATURA_QUIZ } from "@/lib/quiz/limites";

export { MAX_BYTES_ORIGINAL, conferirArquivoOriginal };

/** Uma imagem já preparada no navegador (JPEG reduzido e a miniatura), ainda não enviada. */
export type ImagemQuizLocal = { leitura: Blob; miniatura: Blob; largura: number; altura: number };

export const MENSAGEM_IMAGEM_INVALIDA =
  "Não foi possível aceitar esta imagem. Escolha outra (JPEG, PNG ou WebP, de até 10 MB) e tente de novo.";

/** Os tetos que o servidor e o banco repetem, sobre os bytes já reduzidos. */
export function conferirImagemReduzida(leitura: Uint8Array, miniatura: Uint8Array): boolean {
  return (
    conferirAssinaturaJpeg(leitura) &&
    conferirAssinaturaJpeg(miniatura) &&
    leitura.length <= MAX_BYTES_IMAGEM_QUIZ &&
    miniatura.length <= MAX_BYTES_MINIATURA_QUIZ
  );
}

/**
 * Escolhida a imagem: confere o arquivo e a reduz. Devolve a mensagem em português quando o arquivo é de outro tipo, está
 * vazio, é grande demais, ilegível ou corrompido; quem chama mantém tudo o que a pessoa já escreveu.
 */
export async function prepararImagemQuiz(arquivo: File): Promise<{ ok: true; imagem: ImagemQuizLocal } | { ok: false; mensagem: string }> {
  const conferido = conferirArquivoOriginal(arquivo.type, arquivo.size);
  if (!conferido.ok) return conferido;
  try {
    const { leitura, miniatura, largura, altura } = await reduzirCapa(arquivo);
    return { ok: true, imagem: { leitura, miniatura, largura, altura } };
  } catch (erro) {
    return { ok: false, mensagem: erro instanceof Error ? erro.message : MENSAGEM_IMAGEM_INVALIDA };
  }
}
