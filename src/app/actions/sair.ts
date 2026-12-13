"use server";
// Encerra a sessão (RF-029) e leva ao login. Antes, tira da conta o aparelho em que a pessoa está (notificações no aparelho).
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function sair(formData?: FormData) {
  const supabase = await criarClienteServidor();
  // Feature 015: o aparelho em que a pessoa está deixa de receber as notificações desta conta (outra pessoa pode usar o mesmo aparelho). Se a remoção falhar
  // (sem internet, por exemplo), a saída continua: ao abrir o app, `sincronizar_aparelho_notificacao` limpa o que sobrou.
  const endereco = formData?.get("endereco_aparelho");
  if (typeof endereco === "string" && endereco.startsWith("https://") && endereco.length <= 2000) {
    try {
      await supabase.rpc("remover_aparelho_pelo_endpoint", { p_endpoint: endereco });
    } catch {
      /* segue para a saída */
    }
  }
  await supabase.auth.signOut();
  redirect("/entrar");
}
