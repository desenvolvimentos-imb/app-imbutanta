// Registra a entrada no app (029, RF-005): chamada UMA vez por login (formulário e retorno do Google), nunca na renovação da sessão. Se o registro falhar, a
// entrada não vale: a sessão é encerrada e a pessoa vê uma mensagem (nada é feito sem deixar rastro).
import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { categoriaDoAparelho } from "./dispositivo";

export async function registrarEntrada(supabase: SupabaseClient): Promise<boolean> {
  const aparelho = categoriaDoAparelho((await headers()).get("user-agent"));
  const { error } = await supabase.rpc("historico_registrar_entrada", { p_aparelho: aparelho });
  if (error) {
    await supabase.auth.signOut();
    return false;
  }
  return true;
}
