// Imagens dos estudos (fotos dos blocos e capa): os mesmos passos da imagem do informativo (o navegador REDUZ a foto antes de
// enviar, o servidor confere a assinatura e os tamanhos, o banco confere de novo), com limites próprios. A foto de bloco tem
// UMA versão (lado maior 1280 px, alvo de 200 KB); a capa tem duas (leitura e miniatura de 320 px, alvo de 40 KB).
// Tetos do banco: foto/capa 500 KB, miniatura 60 KB, pré-visualização de vídeo 150 KB. As funções são puras, exceto
// `reduzirFoto` e `reduzirCapa`, que só rodam no navegador.
import { MAX_FOTOS } from "@/lib/estudos/validacao";
import {
  conferirArquivoOriginal,
  MAX_BYTES_ORIGINAL,
  reduzirImagem,
} from "@/lib/informativos/imagem";

export { conferirArquivoOriginal, MAX_BYTES_ORIGINAL };

export const MAX_BYTES_FOTO = 512000; // 500 KB (migração 20261204120003)
export const MAX_BYTES_MINIATURA_CAPA = 61440; // 60 KB
export const MAX_BYTES_PREVIA_VIDEO = 153600; // 150 KB
export const ALVO_BYTES_FOTO = 200 * 1024;
export const ALVO_BYTES_MINIATURA_CAPA = 40 * 1024;
/** Fotos por estudo, contando a capa. */
export const MAX_FOTOS_POR_ESTUDO = MAX_FOTOS;

export type FotoPreparada = { leitura: Blob; largura: number; altura: number };
export type CapaPreparada = { leitura: Blob; miniatura: Blob; largura: number; altura: number };

/** Foto de bloco: uma versão só, abaixo de 200 KB quando possível. */
export async function reduzirFoto(arquivo: File): Promise<FotoPreparada> {
  const { leitura, largura, altura } = await reduzirImagem(arquivo, { alvoLeitura: ALVO_BYTES_FOTO, comMiniatura: false });
  return { leitura, largura, altura };
}

/** Capa: leitura (200 KB) e miniatura (40 KB). */
export async function reduzirCapa(arquivo: File): Promise<CapaPreparada> {
  return reduzirImagem(arquivo, {
    alvoLeitura: ALVO_BYTES_FOTO,
    alvoMiniatura: ALVO_BYTES_MINIATURA_CAPA,
    comMiniatura: true,
  });
}
