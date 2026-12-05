"use server";
// Minha conta (RF-021 a RF-024): nome, sexo e telefone são gravados juntos, numa transação só, pela função `salvar_meus_dados`.
// Telefone inválido bloqueia TUDO (nem o nome muda). O e-mail não muda aqui: é o login da conta.
import { revalidatePath } from "next/cache";
import { exigirSessao } from "@/lib/auth/sessao";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { validarNome } from "@/lib/auth/validacao";
import { lerDadosPessoais } from "@/lib/perfil/ler-formulario";
import { traduzirErroPerfil } from "@/lib/perfil/mensagens-erro";
import { criarClienteServidor } from "@/lib/supabase/server";

const MENSAGEM_TELEFONE_VAZIO = "O telefone é obrigatório. Para remover todos os seus dados, use a exclusão da conta.";

export async function salvarMinhaConta(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const perfil = await exigirSessao();
  if (perfil.situacao !== "aprovado") return { erro: "Sua conta não pode alterar estes dados agora." };

  const nome = validarNome(formData.get("nome"));
  const dados = lerDadosPessoais(formData, { exigirIdade: false });
  const valores = { nome: String(formData.get("nome") ?? ""), ...dados.valores };

  const erros: Record<string, string> = { ...dados.erros };
  if (!nome.ok) erros.nome = nome.mensagem;
  if (!dados.valores.telefone.trim() && erros.telefone) erros.telefone = MENSAGEM_TELEFONE_VAZIO;
  if (Object.keys(erros).length > 0 || !nome.ok || !dados.sexo || !dados.telefone || !dados.pais) return { erros, valores };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_meus_dados", {
    p_nome: nome.valor,
    p_sexo: dados.sexo,
    p_telefone: dados.telefone,
    p_pais: dados.pais,
    p_maioridade: false,
  });
  if (error) return { erro: traduzirErroPerfil(error), valores };

  revalidatePath("/", "layout");
  return { info: "Seus dados foram salvos.", valores };
}
