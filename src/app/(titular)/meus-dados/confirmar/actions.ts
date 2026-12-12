"use server";
// Confirmar que é a própria pessoa antes de baixar (feature 014, research.md D7): entrar de novo pelo MESMO meio (senha ou Google). Isso renova o
// carimbo de entrada do token, que o banco confere. Depois volta a "Meus dados" com o formato já escolhido.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import { urlDoSite } from "@/lib/auth/url-do-site";
import { formatoValido } from "@/lib/meus-dados/consultas";
import { MSG_SENHA_INCORRETA } from "@/lib/meus-dados/mensagens-erro";
import { criarClienteServidor } from "@/lib/supabase/server";

/** Onde voltar depois de confirmar: a tela com o formato marcado (ou só a tela, se o formato não vier). */
function destino(formato: unknown): string {
  return formatoValido(formato) ? `/meus-dados?confirmado=1&formato=${formato}` : "/meus-dados";
}

export async function confirmarComSenha(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const senha = String(formData.get("senha") ?? "");
  if (!senha) return { erros: { senha: "Informe a sua senha." } };

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) redirect("/entrar");

  const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: senha });
  if (error) {
    // Senha errada tem texto próprio desta tela; limite de tentativas e falta de conexão usam os textos de sempre.
    return { erro: error.code === "invalid_credentials" ? MSG_SENHA_INCORRETA : traduzirErro(error) };
  }
  // redirect() lança uma exceção interna do Next; por isso fica fora de try/catch.
  redirect(destino(formData.get("formato")));
}

export async function confirmarComGoogle(formData: FormData) {
  const guarda = await cookies();
  guarda.set("voltar", destino(formData.get("formato")), { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/" });

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    // `prompt=login` faz o Google pedir a conta de novo, em vez de reaproveitar a sessão que já estava aberta.
    options: { redirectTo: `${await urlDoSite()}/auth/callback`, queryParams: { prompt: "login" } },
  });
  if (error || !data.url) redirect("/meus-dados?alerta=falha");
  redirect(data.url);
}
