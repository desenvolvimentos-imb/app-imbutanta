"use server";
// Envia UM contador anônimo do guia de instalação (feature 025, RF-025 a RF-028). Recebe só valores fechados; o banco confere de novo.
// Qualquer falha é engolida: o contador é só estatística, e a pessoa nunca vê erro por causa dele.
import { z } from "zod";
import { criarClienteServidor } from "@/lib/supabase/server";
import { EVENTOS_CONTADOR, NAVEGADORES_CONTADOR, SISTEMAS_CONTADOR } from "@/lib/instalacao/eventos";

const Pedido = z.object({ sistema: z.enum(SISTEMAS_CONTADOR), navegador: z.enum(NAVEGADORES_CONTADOR), evento: z.enum(EVENTOS_CONTADOR) });

export async function registrarEventoInstalacao(sistema: string, navegador: string, evento: string): Promise<{ ok: true }> {
  try {
    const pedido = Pedido.safeParse({ sistema, navegador, evento });
    if (!pedido.success) return { ok: true };
    const supabase = await criarClienteServidor();
    await supabase.rpc("registrar_evento_instalacao", { p_sistema: pedido.data.sistema, p_navegador: pedido.data.navegador, p_evento: pedido.data.evento });
  } catch {
    /* de propósito: falha de contador nunca aparece */
  }
  return { ok: true };
}
