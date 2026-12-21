"use server";

import { revalidatePath } from "next/cache";
import { idValido } from "@/lib/escalas/consultas";
import { mensagemDoErroDaFolha } from "@/lib/folha-culto/erros";
import type { MomentoEmEdicao } from "@/lib/folha-culto/validacao";
import { criarClienteServidor } from "@/lib/supabase/server";

export type ResultadoDaOrdem =
  | { ok: true }
  | { ok: false; mensagem: string; confirmarSubstituicao: boolean };

function falha(codigo: string): ResultadoDaOrdem {
  return { ok: false, mensagem: mensagemDoErroDaFolha(codigo), confirmarSubstituicao: codigo === "ordem_ja_existe" };
}

async function gravar(
  ocorrencia: string,
  versao: number,
  funcao: "salvar_ordem_culto" | "publicar_ordem_culto" | "copiar_ordem_culto",
  argumentos: Record<string, unknown>,
): Promise<ResultadoDaOrdem> {
  if (typeof ocorrencia !== "string" || !idValido(ocorrencia)) return falha("culto_invalido");
  if (!Number.isSafeInteger(versao) || versao < 0 || versao > 2147483647) return falha("conflito_versao");

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc(funcao, argumentos);
  if (error) return falha(error.message);

  revalidatePath(`/agenda/${ocorrencia}/folha`);
  return { ok: true };
}

export async function salvarOrdem(ocorrencia: string, versao: number, momentos: MomentoEmEdicao[]) {
  return gravar(ocorrencia, versao, "salvar_ordem_culto", {
    p_ocorrencia: ocorrencia, p_versao: versao, p_momentos: momentos,
  });
}

export async function publicarOrdem(ocorrencia: string, versao: number, publicar: boolean) {
  return gravar(ocorrencia, versao, "publicar_ordem_culto", {
    p_ocorrencia: ocorrencia, p_versao: versao, p_publicar: publicar,
  });
}

export async function copiarOrdem(destino: string, origem: string, versao: number, substituir: boolean) {
  if (typeof origem !== "string" || !idValido(origem)) return falha("culto_invalido");
  return gravar(destino, versao, "copiar_ordem_culto", {
    p_destino: destino, p_origem: origem, p_versao_destino: versao, p_substituir: substituir,
  });
}
