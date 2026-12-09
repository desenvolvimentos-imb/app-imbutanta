// Marcar ou desmarcar a conclusão de um estudo (feature 017). Separado da Server Action para ser testado com um banco de mentira.
// Regra: NUNCA devolve "concluído" se o banco não guardou (RF-006): qualquer falha vira `{ ok: false }` e a tela mantém o estado anterior.
import { mensagemDeErroConclusao, MSG_FALHA, MSG_INDISPONIVEL } from "@/lib/progresso/erros";

export type AcaoConclusao = "marcar" | "desmarcar";
export type ResultadoConclusao = { ok: true; concluidoEm: string | null } | { ok: false; erro: string };

/** O mínimo do cliente do Supabase de que esta função precisa. */
export type ClienteRpc = {
  rpc(nome: string, args?: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message?: string | null; code?: string | null } | null }>;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function alternarConclusaoNoBanco(cliente: ClienteRpc, estudoId: unknown, acao: unknown): Promise<ResultadoConclusao> {
  if (typeof estudoId !== "string" || !UUID.test(estudoId)) return { ok: false, erro: MSG_INDISPONIVEL };
  if (acao !== "marcar" && acao !== "desmarcar") return { ok: false, erro: MSG_FALHA };
  try {
    const { data, error } =
      acao === "marcar"
        ? await cliente.rpc("marcar_conclusao_estudo", { p_estudo: estudoId })
        : await cliente.rpc("desmarcar_conclusao_estudo", { p_estudo: estudoId });
    if (error) return { ok: false, erro: mensagemDeErroConclusao(error) };
    if (acao === "marcar") {
      // O banco devolve a data da conclusão que ficou; sem ela não há como afirmar que foi guardado.
      return typeof data === "string" ? { ok: true, concluidoEm: data } : { ok: false, erro: MSG_FALHA };
    }
    return { ok: true, concluidoEm: null };
  } catch {
    return { ok: false, erro: MSG_FALHA };
  }
}
