// Imagem do informativo (RF-009 a RF-012): o navegador REDUZ a foto antes de enviar (lado maior 1280 px
// para a leitura e 320 px para a miniatura, em JPEG), o servidor confere assinatura e tamanhos, e o banco
// confere de novo (rede de proteção contra chamada direta). Tetos do banco: 500 KB e 60 KB.
// As funções acima de `reduzirImagem` são PURAS (testadas em Vitest); `reduzirImagem` só roda no navegador.

export const MAX_BYTES_LEITURA = 512000; // 500 KB (migração 20261202120005)
export const MAX_BYTES_MINIATURA = 61440; // 60 KB
export const MAX_BYTES_ORIGINAL = 10 * 1024 * 1024; // arquivo escolhido pela pessoa
/** Alvos do navegador: ficam abaixo dos tetos do banco, com folga. */
export const ALVO_BYTES_LEITURA = 300 * 1024;
export const ALVO_BYTES_MINIATURA = 40 * 1024;
export const LADO_LEITURA = 1280;
export const LADO_MINIATURA = 320;

const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"];
/** Qualidades de JPEG tentadas, da mais alta para a mais baixa. */
const QUALIDADES = [0.85, 0.75, 0.65, 0.55, 0.45, 0.35, 0.25];

/** O arquivo começa com a assinatura de JPEG (FF D8 FF)? */
export function conferirAssinaturaJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

/** Os dois arquivos existem e cabem nos tetos do banco (leitura 500 KB, miniatura 60 KB)? */
export function conferirTamanhos(bytesLeitura: number, bytesMiniatura: number): boolean {
  return (
    bytesLeitura > 0 && bytesLeitura <= MAX_BYTES_LEITURA && bytesMiniatura > 0 && bytesMiniatura <= MAX_BYTES_MINIATURA
  );
}

/** Reduz mantendo a proporção, pelo lado maior; nunca amplia e nunca devolve lado menor que 1. */
export function calcularDimensoes(
  largura: number,
  altura: number,
  maximo: number,
): { largura: number; altura: number } {
  if (!Number.isFinite(largura) || !Number.isFinite(altura) || largura <= 0 || altura <= 0) {
    throw new Error("Dimensões da imagem inválidas.");
  }
  const maior = Math.max(largura, altura);
  if (maior <= maximo) return { largura: Math.round(largura), altura: Math.round(altura) };
  const escala = maximo / maior;
  return {
    largura: Math.max(1, Math.round(largura * escala)),
    altura: Math.max(1, Math.round(altura * escala)),
  };
}

/**
 * Baixa a qualidade do JPEG em passos até o resultado caber no teto. `tamanhoCom(qualidade)` codifica e
 * devolve o tamanho em bytes (síncrono ou assíncrono). Se nenhuma qualidade couber, devolve a menor tentativa
 * com `coube: false` (quem chama reduz as dimensões).
 */
export async function escolherQualidade(
  tamanhoCom: (qualidade: number) => number | Promise<number>,
  teto: number,
): Promise<{ qualidade: number; tamanho: number; coube: boolean }> {
  let ultimo = { qualidade: QUALIDADES[0], tamanho: Number.POSITIVE_INFINITY };
  for (const qualidade of QUALIDADES) {
    const tamanho = await tamanhoCom(qualidade);
    ultimo = { qualidade, tamanho };
    if (tamanho <= teto) return { qualidade, tamanho, coube: true };
  }
  return { ...ultimo, coube: false };
}

/** Confere o arquivo ESCOLHIDO (antes de reduzir): tipo aceito e no máximo 10 MB. */
export function conferirArquivoOriginal(
  tipo: string,
  tamanho: number,
): { ok: true } | { ok: false; mensagem: string } {
  if (!TIPOS_ACEITOS.includes(tipo)) {
    return { ok: false, mensagem: "Escolha uma imagem JPEG, PNG ou WebP." };
  }
  if (tamanho <= 0) {
    return { ok: false, mensagem: "O arquivo está vazio. Escolha outra imagem." };
  }
  if (tamanho > MAX_BYTES_ORIGINAL) {
    return { ok: false, mensagem: "A imagem é grande demais. Escolha uma de até 10 MB." };
  }
  return { ok: true };
}

// --- Só no navegador -----------------------------------------------------------------------------------------

function paraBlob(canvas: HTMLCanvasElement, qualidade: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível preparar a imagem."))),
      "image/jpeg",
      qualidade,
    );
  });
}

async function gerarJpeg(
  imagem: ImageBitmap,
  lado: number,
  alvo: number,
): Promise<{ blob: Blob; largura: number; altura: number }> {
  let maximo = lado;
  // Se nem a qualidade mais baixa couber, encolhe 20% e tenta de novo (no máximo 4 vezes).
  for (let tentativa = 0; tentativa < 5; tentativa += 1) {
    const { largura, altura } = calcularDimensoes(imagem.width, imagem.height, maximo);
    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("Não foi possível preparar a imagem.");
    // Fundo branco: PNG/WebP com transparência não pode virar preto no JPEG.
    contexto.fillStyle = "#ffffff";
    contexto.fillRect(0, 0, largura, altura);
    contexto.drawImage(imagem, 0, 0, largura, altura);

    const escolha = await escolherQualidade(async (q) => (await paraBlob(canvas, q)).size, alvo);
    if (escolha.coube || tentativa === 4) return { blob: await paraBlob(canvas, escolha.qualidade), largura, altura };
    maximo = Math.max(1, Math.round(Math.max(largura, altura) * 0.8));
  }
  throw new Error("Não foi possível preparar a imagem.");
}

export type OpcoesReducao = {
  /** Alvo de bytes da versão de leitura (padrão: 300 KB, o do informativo). */
  alvoLeitura?: number;
  /** Gera também a miniatura (padrão: sim). As fotos dos blocos dos estudos não têm miniatura. */
  comMiniatura?: boolean;
  /** Alvo de bytes da miniatura (padrão: 40 KB). */
  alvoMiniatura?: number;
};

/**
 * Gera a versão de leitura (e, por padrão, a miniatura) em JPEG. `largura`/`altura` são as da versão de leitura.
 * Erro claro se o arquivo não for imagem decodificável.
 */
export async function reduzirImagem(
  arquivo: File,
  opcoes?: OpcoesReducao,
): Promise<{ leitura: Blob; miniatura: Blob; largura: number; altura: number }>;
export async function reduzirImagem(
  arquivo: File,
  opcoes: OpcoesReducao & { comMiniatura: false },
): Promise<{ leitura: Blob; miniatura?: undefined; largura: number; altura: number }>;
export async function reduzirImagem(
  arquivo: File,
  opcoes: OpcoesReducao = {},
): Promise<{ leitura: Blob; miniatura?: Blob; largura: number; altura: number }> {
  const { alvoLeitura = ALVO_BYTES_LEITURA, comMiniatura = true, alvoMiniatura = ALVO_BYTES_MINIATURA } = opcoes;
  let imagem: ImageBitmap;
  try {
    imagem = await createImageBitmap(arquivo);
  } catch {
    throw new Error("Não foi possível abrir esta imagem. Escolha outra (JPEG, PNG ou WebP).");
  }
  try {
    const leitura = await gerarJpeg(imagem, LADO_LEITURA, alvoLeitura);
    const miniatura = comMiniatura ? (await gerarJpeg(imagem, LADO_MINIATURA, alvoMiniatura)).blob : undefined;
    return { leitura: leitura.blob, miniatura, largura: leitura.largura, altura: leitura.altura };
  } finally {
    imagem.close();
  }
}
