"use server";
// "Limpar meu progresso" (feature 017, RF-024): apaga TODAS as conclusões da pessoa logada. A tela de confirmação é a página ao lado;
// a regra (só as próprias) é da função do banco, que usa `auth.uid()`.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function limparProgresso(): Promise<void> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("limpar_meu_progresso");
  if (error) {
    console.error("[progresso] falha ao limpar", error.message);
    redirect("/estudos/meu-progresso?alerta=erro");
  }
  revalidatePath("/estudos");
  revalidatePath("/estudos/meu-progresso");
  revalidatePath("/inicio");
  redirect("/estudos/meu-progresso?alerta=limpo");
}
