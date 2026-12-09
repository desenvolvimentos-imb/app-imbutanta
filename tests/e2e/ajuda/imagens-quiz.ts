// Ajuda para os testes do quiz com imagens (016): gera JPEGs fictícios e cria imagens pelo cliente administrativo.
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { clienteAdmin } from "./admin";
import type { QuizCriado } from "./quiz";

/** Um JPEG de verdade (abre no navegador), de uma cor lisa. Nenhuma foto real: só dado fictício. */
export async function jpegFicticio(largura = 640, altura = 480, cor = "#3b6ea5"): Promise<Buffer> {
  return sharp({ create: { width: largura, height: altura, channels: 3, background: cor } }).jpeg({ quality: 70 }).toBuffer();
}

const hex = (b: Buffer) => `\\x${b.toString("hex")}`;

/** Põe uma imagem na pergunta (ou na alternativa, se `alternativaId`) do quiz, direto no banco. Devolve o id da imagem. */
export async function criarImagemDireta(dados: {
  quiz: QuizCriado;
  perguntaIndice?: number;
  alternativaIndice?: number;
  descricao?: string;
  cor?: string;
}): Promise<string> {
  const pergunta = dados.quiz.perguntas[dados.perguntaIndice ?? 0];
  const alternativaId = dados.alternativaIndice === undefined ? null : pergunta.alternativas[dados.alternativaIndice]?.id;
  if (dados.alternativaIndice !== undefined && !alternativaId) throw new Error("alternativa inexistente no quiz de apoio");
  const grande = await jpegFicticio(640, 480, dados.cor);
  const pequena = await jpegFicticio(160, 120, dados.cor);
  const id = randomUUID();
  const { error } = await clienteAdmin()
    .from("imagens_quiz")
    .insert({
      id,
      quiz_id: dados.quiz.quizId,
      pergunta_id: pergunta.id,
      alternativa_id: alternativaId,
      descricao: dados.descricao ?? "Imagem fictícia de teste",
      largura: 640,
      altura: 480,
      leitura: hex(grande),
      miniatura: hex(pequena),
    });
  if (error) throw error;
  return id;
}
