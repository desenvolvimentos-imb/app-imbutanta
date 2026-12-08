"use server";
// Ações da tela "Avisos": carregar a página seguinte e marcar todos como lidos. A pessoa é sempre a da sessão (o banco decide); aqui só se valida a entrada
// e se devolve mensagem em português, sem termo técnico (feature 015, contracts/rotas-e-telas.md).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { atualizarPendencias } from "@/lib/navegacao/atualizar";
import { listarAvisos, marcarTodosComoLidos, type PaginaDeAvisos } from "@/lib/avisos/consultas";
import { MSG_FALHA } from "@/lib/avisos/mensagens-erro";

const PedidoDePagina = z.object({
  filtro: z.enum(["todos", "nao_lidos"]),
  cursor: z.string().min(1).max(300),
});

export type ResultadoDePagina = ({ ok: true } & PaginaDeAvisos) | { ok: false; erro: string };

/** "Carregar mais": a próxima página depois do cursor recebido. Cursor inválido é recusado sem consultar o banco. */
export async function carregarMaisAvisos(filtro: string, cursor: string): Promise<ResultadoDePagina> {
  const pedido = PedidoDePagina.safeParse({ filtro, cursor });
  if (!pedido.success) return { ok: false, erro: MSG_FALHA };
  try {
    return { ok: true, ...(await listarAvisos(pedido.data)) };
  } catch {
    return { ok: false, erro: MSG_FALHA };
  }
}

export type ResultadoDeMarcar = { ok: true; marcados: number } | { ok: false; erro: string };

export async function marcarTodosComoLidosAcao(): Promise<ResultadoDeMarcar> {
  try {
    const marcados = await marcarTodosComoLidos();
    revalidatePath("/avisos");
    atualizarPendencias();
    return { ok: true, marcados };
  } catch {
    return { ok: false, erro: MSG_FALHA };
  }
}
