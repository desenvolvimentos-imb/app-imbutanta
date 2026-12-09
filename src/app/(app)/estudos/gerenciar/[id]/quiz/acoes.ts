"use server";
// Server Actions da gestão do quiz. A regra de verdade (quem pode, limites, estados) está nas funções SQL; aqui se valida a
// FORMA, se repassa e se traduz o erro. Devolvem `{ ok: true, ... }` ou `{ ok: false, erro, ... }` e NUNCA lançam: o editor não
// perde o que a pessoa escreveu.
import { revalidatePath } from "next/cache";
import type { ItemCorrecao, RespostaEnvio } from "@/app/(app)/estudos/[id]/quiz/acoes";
import { lerDetalheQuizInvalido, traduzirErroQuiz } from "@/lib/quiz/erros";
import { conferirImagemReduzida, MENSAGEM_IMAGEM_INVALIDA } from "@/lib/quiz/imagem";
import type { ResultadoAcaoQuiz } from "@/lib/quiz/resultado-acao";
import { validarId, validarPerguntasParaSalvar, validarRespostas } from "@/lib/quiz/validacao";
import { criarClienteServidor } from "@/lib/supabase/server";

function atualizarTelas(estudoId: string) {
  revalidatePath(`/estudos/${estudoId}`);
  revalidatePath(`/estudos/${estudoId}/quiz`);
  revalidatePath(`/estudos/gerenciar/${estudoId}`);
  revalidatePath(`/estudos/gerenciar/${estudoId}/quiz`);
}

const SEM_CONEXAO = "Não foi possível falar com o servidor agora. O que você escreveu continua na tela: confira a conexão e tente de novo.";

/** O erro do banco com a pergunta e o campo (quando ele informa), para a tela marcar junto do campo. */
function falha(error: { message?: string; details?: string }): { ok: false; erro: string; codigo?: string; pergunta?: number; campo?: string } {
  const d = lerDetalheQuizInvalido(error.details);
  return { ok: false, erro: traduzirErroQuiz(error), codigo: error.message, ...(d ? { pergunta: d.pergunta, campo: d.campo } : {}) };
}

/** Reescreve o quiz inteiro do estudo (e o cria se faltar). Só em rascunho. Devolve o id do quiz. */
export async function salvarQuiz(estudoId: string, perguntas: unknown): Promise<ResultadoAcaoQuiz<{ quizId: string }>> {
  const id = validarId(estudoId);
  if (!id.ok) return { ok: false, erro: "Estudo não encontrado." };
  const lido = validarPerguntasParaSalvar(perguntas);
  if (!lido.ok) return { ok: false, erro: lido.mensagem };
  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase.rpc("salvar_quiz", { p_estudo: id.valor, p_perguntas: lido.valor as never });
    if (error) return falha(error);
    if (typeof data !== "string") return { ok: false, erro: "Não foi possível salvar o quiz. Tente de novo." };
    atualizarTelas(id.valor);
    return { ok: true, quizId: data };
  } catch {
    return { ok: false, erro: SEM_CONEXAO, codigo: "rede" };
  }
}

const comoHex = (bytes: Uint8Array) => `\\x${Buffer.from(bytes).toString("hex")}`;

async function lerArquivo(valor: FormDataEntryValue | null): Promise<Uint8Array | null> {
  if (!(valor instanceof Blob) || valor.size === 0) return null;
  return new Uint8Array(await valor.arrayBuffer());
}

const lerLado = (valor: FormDataEntryValue | null): number | null => {
  const n = typeof valor === "string" ? Number(valor) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= 4000 ? n : null;
};

/**
 * Recebe UMA imagem já reduzida pelo navegador (leitura e miniatura em JPEG), confere a forma (assinatura, tetos, medidas) e a
 * guarda como PENDENTE; ela só passa a fazer parte do quiz quando `salvarQuiz` a cita. Quem pode (gerenciar o estudo) é do banco.
 * Nunca lança: o editor não perde o que a pessoa escreveu.
 */
export async function enviarImagemQuiz(estudoId: string, formulario: FormData): Promise<ResultadoAcaoQuiz<{ id: string }>> {
  const id = validarId(estudoId);
  if (!id.ok) return { ok: false, erro: "Estudo não encontrado." };
  const largura = lerLado(formulario.get("largura"));
  const altura = lerLado(formulario.get("altura"));
  const leitura = await lerArquivo(formulario.get("leitura"));
  const miniatura = await lerArquivo(formulario.get("miniatura"));
  if (largura === null || altura === null || !leitura || !miniatura || !conferirImagemReduzida(leitura, miniatura)) {
    return { ok: false, erro: MENSAGEM_IMAGEM_INVALIDA, codigo: "imagem_invalida" };
  }
  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase.rpc("guardar_imagem_pendente_quiz", {
      p_estudo: id.valor,
      p_largura: largura,
      p_altura: altura,
      p_leitura: comoHex(leitura),
      p_miniatura: comoHex(miniatura),
    });
    if (error) return falha(error);
    if (typeof data !== "string") return { ok: false, erro: MENSAGEM_IMAGEM_INVALIDA, codigo: "imagem_invalida" };
    return { ok: true, id: data };
  } catch {
    return { ok: false, erro: SEM_CONEXAO, codigo: "rede" };
  }
}

export type AcaoDeEstadoQuiz = "publicar" | "despublicar";

/** Muda o estado do quiz (a regra de quem pode e de qual estado para qual é do banco). */
export async function mudarEstadoQuiz(estudoId: string, acao: AcaoDeEstadoQuiz): Promise<ResultadoAcaoQuiz> {
  const id = validarId(estudoId);
  if (!id.ok) return { ok: false, erro: "Estudo não encontrado." };
  if (acao !== "publicar" && acao !== "despublicar") return { ok: false, erro: "Ação desconhecida." };
  try {
    const supabase = await criarClienteServidor();
    const { error } = await supabase.rpc(acao === "publicar" ? "publicar_quiz" : "despublicar_quiz", { p_estudo: id.valor });
    atualizarTelas(id.valor);
    if (error) return falha(error);
    return { ok: true };
  } catch {
    return { ok: false, erro: SEM_CONEXAO, codigo: "rede" };
  }
}

/** Exclui o quiz e TODOS os resultados (irreversível; a tela pede confirmação antes). */
export async function excluirQuiz(estudoId: string): Promise<ResultadoAcaoQuiz> {
  const id = validarId(estudoId);
  if (!id.ok) return { ok: false, erro: "Estudo não encontrado." };
  try {
    const supabase = await criarClienteServidor();
    const { error } = await supabase.rpc("excluir_quiz", { p_estudo: id.valor });
    atualizarTelas(id.valor);
    if (error) return falha(error);
    return { ok: true };
  } catch {
    return { ok: false, erro: SEM_CONEXAO, codigo: "rede" };
  }
}

/** Prévia: quem gerencia responde como o leitor, sem contar. Devolve a mesma forma do envio (o identificador é ignorado). */
export async function corrigirPrevia(estudoId: string, _tentativaId: string, respostas: unknown): Promise<RespostaEnvio> {
  const id = validarId(estudoId);
  const lidas = validarRespostas(respostas);
  if (!id.ok || !lidas.ok) return { ok: false, erro: "Não foi possível corrigir. Comece a prévia de novo.", codigo: "invalido" };
  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase.rpc("corrigir_previa_quiz", { p_estudo: id.valor, p_respostas: lidas.valor as never });
    if (error) return { ok: false, erro: traduzirErroQuiz(error), codigo: error.message };
    const r = data as { acertos: number; total: number; itens: ItemCorrecao[] } | null;
    if (!r) return { ok: false, erro: "Não foi possível corrigir. Tente de novo." };
    return { ok: true, tentativaId: "previa", acertos: r.acertos, total: r.total, repetida: false, itens: r.itens };
  } catch {
    return { ok: false, erro: "Não foi possível corrigir agora. Confira a conexão e tente de novo.", codigo: "rede" };
  }
}
