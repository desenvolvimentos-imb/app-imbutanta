"use server";
// Completar o cadastro (RF-010 a RF-012): grava sexo, telefone e confirmação de idade pela função `salvar_meus_dados`
// (a regra de verdade está no banco) e, para a conta pendente que ainda não pediu ministério, os pedidos marcados.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ADIAR_CADASTRO, OPCOES_COOKIE_ADIAR, valorDoAdiamento } from "@/lib/auth/adiar-cadastro";
import { caminhoVoltarSeguro } from "@/lib/auth/redirecionamento";
import { exigirSessao } from "@/lib/auth/sessao";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { criarClienteServidor } from "@/lib/supabase/server";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import { validarIdsMinisterios } from "@/lib/ministerios/validacao";
import { lerDadosPessoais } from "@/lib/perfil/ler-formulario";
import { traduzirErroPerfil } from "@/lib/perfil/mensagens-erro";

const IGNORAR = ["pedido_duplicado", "ja_participa"];

export async function completarCadastro(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const perfil = await exigirSessao();
  const pendente = perfil.situacao === "pendente";
  if (perfil.situacao !== "pendente" && perfil.situacao !== "aprovado") redirect("/entrar");

  const dados = lerDadosPessoais(formData, { exigirIdade: pendente });
  if (Object.keys(dados.erros).length > 0 || !dados.sexo || !dados.telefone || !dados.pais) {
    return { erros: dados.erros, valores: dados.valores };
  }

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_meus_dados", {
    p_nome: perfil.nome,
    p_sexo: dados.sexo,
    p_telefone: dados.telefone,
    p_pais: dados.pais,
    p_maioridade: dados.maioridade,
  });
  if (error) return { erro: traduzirErroPerfil(error), valores: dados.valores };

  // Ministérios: só a conta pendente os escolhe aqui. Cada um vira um pedido (a função confere tudo no banco).
  if (pendente) {
    let erroPedido: string | undefined;
    for (const id of validarIdsMinisterios(formData.getAll("ministerios"))) {
      const { error: e } = await supabase.rpc("pedir_entrada_ministerio", { p_ministerio: id });
      if (e && !IGNORAR.includes(e.message)) erroPedido ??= traduzirErro(e);
    }
    if (erroPedido) return { erro: erroPedido, valores: dados.valores };
  }

  revalidatePath("/", "layout");
  redirect(pendente ? "/aguardando-aprovacao" : caminhoVoltarSeguro(String(formData.get("voltar") ?? "")));
}

// "Agora não": só para conta aprovada. Grava um cookie de sessão e leva a pessoa à página que queria abrir (ou ao início).
export async function agoraNao(formData: FormData): Promise<void> {
  const perfil = await exigirSessao();
  if (perfil.situacao !== "aprovado") redirect("/completar-cadastro");
  (await cookies()).set(COOKIE_ADIAR_CADASTRO, valorDoAdiamento(), OPCOES_COOKIE_ADIAR);
  redirect(caminhoVoltarSeguro(String(formData.get("voltar") ?? "")));
}
