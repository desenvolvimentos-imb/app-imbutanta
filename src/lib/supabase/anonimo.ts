// Cliente do Supabase para o VISITANTE: usa só a chave pública e NÃO tem sessão (nenhum cookie é lido
// ou gravado). É criado a cada chamada.
//
// Por que as páginas públicas NÃO usam `criarClienteServidor`: quem já está logado e abre a página
// pública deve vê-la como visitante (RF-009 e RF-023). Se o cliente carregasse os cookies de login, o
// banco trataria a requisição como a do membro, e o resultado poderia (hoje ou no futuro) depender de
// quem pede. Sem sessão, o banco responde ao papel `anon`, sempre igual. Também evita ler o login a
// cada abertura e impede `Set-Cookie`, que atrapalharia o cache da imagem.
import { createClient } from "@supabase/supabase-js";

export function criarClienteAnonimo() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
