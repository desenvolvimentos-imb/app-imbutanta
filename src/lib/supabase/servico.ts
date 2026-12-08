// Cliente do Supabase com a chave de SERVIÇO (`service_role`): ignora as políticas de linha. SÓ SERVIDOR e SÓ a rota de envio de avisos o usa (feature 015, ADR 0024):
// ela precisa ler os dados técnicos dos aparelhos, que nenhuma pessoa consegue ler. A chave vem do ambiente e nunca vai ao navegador nem ao repositório.
import { createClient } from "@supabase/supabase-js";

export function criarClienteDeServico() {
  if (typeof window !== "undefined") throw new Error("A chave de serviço nunca pode ser usada no navegador.");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Chave de serviço não configurada.");
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}
