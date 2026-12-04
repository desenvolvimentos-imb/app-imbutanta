"use server";
// Server Action do leitor: enviar uma tentativa do quiz. A regra de verdade (quem pode, versão, correção) está no banco
// (`enviar_tentativa_quiz`); aqui se valida a FORMA, se chama com a sessão da pessoa e se traduz o erro. Nunca lança para a
// tela e não guarda nada além do que o banco guarda.
import { traduzirErroQuiz } from "@/lib/quiz/erros";
import { validarTentativa } from "@/lib/quiz/validacao";
import { criarClienteServidor } from "@/lib/supabase/server";

export type ItemCorrecao = {
  pergunta_id: string;
  marcada_id: string;
  correta_id: string | null;
  acertou: boolean;
  explicacao: string | null;
};

export type ResultadoTentativa = {
  tentativaId: string;
  acertos: number;
  total: number;
  repetida: boolean;
  itens: ItemCorrecao[] | null;
};

export type RespostaEnvio = ({ ok: true } & ResultadoTentativa) | { ok: false; erro: string; codigo?: string };

export async function enviarTentativa(
  quizId: string,
  versao: string,
  tentativaId: string,
  respostas: unknown,
): Promise<RespostaEnvio> {
  const lido = validarTentativa({ quizId, versao, tentativaId, respostas });
  if (!lido.ok) return { ok: false, erro: "Não foi possível enviar. Comece o quiz de novo.", codigo: "invalido" };
  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase.rpc("enviar_tentativa_quiz", {
      p_tentativa: lido.valor.tentativaId,
      p_quiz: lido.valor.quizId,
      p_versao: lido.valor.versao,
      p_respostas: lido.valor.respostas as never,
    });
    if (error) return { ok: false, erro: traduzirErroQuiz(error, "envio"), codigo: error.message };
    const r = data as {
      tentativa_id: string;
      acertos: number;
      total: number;
      repetida: boolean;
      itens: ItemCorrecao[] | null;
    } | null;
    if (!r) return { ok: false, erro: "Não foi possível enviar. Tente de novo." };
    return { ok: true, tentativaId: r.tentativa_id, acertos: r.acertos, total: r.total, repetida: r.repetida, itens: r.itens ?? null };
  } catch {
    // Falha de rede ou do servidor: a tela mantém as respostas e oferece "Tentar de novo" com o MESMO identificador.
    return { ok: false, erro: "Não foi possível enviar agora. Confira a conexão e tente de novo.", codigo: "rede" };
  }
}
