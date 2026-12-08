// Depois de entrar (senha, Google ou link de email), decide para onde a pessoa vai:
// aprovados voltam à página que tentavam abrir (se houver); os demais vão à tela da situação.
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { COOKIE_ADIAR_CADASTRO } from "./adiar-cadastro";
import { caminhoVoltarSeguro } from "./redirecionamento";
import { COMPLETAR_CADASTRO, destinoPara, ehMeusDados, rotaDaSituacao, type Papel, type Situacao } from "./permissoes";
import { lideraAlgumMinisterio } from "./lideranca";

export async function destinoPosLogin(supabase: SupabaseClient, voltar?: string | null): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "/entrar";

  // Quem entrou de novo só para CONFIRMAR A IDENTIDADE em "Meus dados" volta para lá, em qualquer situação de conta (feature 014).
  const pedido = caminhoVoltarSeguro(voltar);
  if (ehMeusDados(pedido)) return pedido;

  // Entrar de novo traz a tela "Complete seu cadastro" de volta, mesmo que a pessoa tenha tocado "Agora não" antes.
  (await cookies()).delete(COOKIE_ADIAR_CADASTRO);

  const { data } = await supabase.from("perfis").select("situacao, papel, cadastro_completo").eq("id", user.id).maybeSingle();
  const situacao = (data?.situacao as Situacao | undefined) ?? "pendente";
  const papel = (data?.papel as Papel | undefined) ?? "membro";

  const completo = (data?.cadastro_completo as boolean | undefined) ?? true;

  // Pendente com o cadastro incompleto (Google ou dados inválidos) vai direto completar; aprovado incompleto também, ao entrar (a tela é adiável).
  if (situacao === "pendente" && !completo) return COMPLETAR_CADASTRO;
  if (situacao !== "aprovado") return rotaDaSituacao(situacao);
  const alvo = caminhoVoltarSeguro(voltar);
  // A tela é adiável: "Agora não" leva à página que a pessoa queria abrir.
  if (!completo) return alvo === "/inicio" ? COMPLETAR_CADASTRO : `${COMPLETAR_CADASTRO}?voltar=${encodeURIComponent(alvo)}`;

  // Se o papel não permite a página pedida, cai no início.
  const caminho = alvo.split(/[?#]/)[0];
  const lidera = await lideraAlgumMinisterio(supabase);
  return destinoPara(situacao, papel, caminho, lidera) ? "/inicio" : alvo;
}
