"use server";
// CARREGADOR DE CAPÍTULO PARA A JANELA DE CONSULTA (feature 030, T072; T070/T071 preservadas). O cliente (`JanelaReferencia`) não lê o banco: pede UM
// capítulo por chamada a esta ação, que usa a sessão da pessoa e a função `biblia_ler_capitulo` (só autenticado; a tabela não tem SELECT direto).
// Sem listagem, sem pacote, sem cache compartilhado (ação de servidor é POST, nunca cacheada), sem log do conteúdo. Não depende de consentimento: ler
// não grava nada pessoal. Anônimo, versão não publicada ou capítulo inexistente: `null`.
import { lerCapitulo } from "@/lib/biblia/capitulo-servidor";

export type CapituloDaAcao = { versao: string; revisao: string; livro: string; capitulo: number; unidades: { numero: number; texto: string }[] };

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function carregarCapituloDaBiblia(versao: string, livro: string, capitulo: number): Promise<CapituloDaAcao | null> {
  if (typeof versao !== "string" || typeof livro !== "string" || !ID.test(versao) || !ID.test(livro) || !Number.isInteger(capitulo) || capitulo < 1 || capitulo > 999) return null;
  const r = await lerCapitulo(versao, livro, capitulo);
  if (!r.ok) return null;
  const { versao: v, revisao, livro: l, capitulo: c, unidades } = r.capitulo;
  return { versao: v, revisao, livro: l, capitulo: c, unidades: unidades.map((u) => ({ numero: u.numero, texto: u.texto })) };
}
