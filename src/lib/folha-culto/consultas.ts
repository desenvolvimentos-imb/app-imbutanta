import { idValido } from "@/lib/escalas/consultas";
import { criarClienteServidor } from "@/lib/supabase/server";
import { mensagemDoErroDaFolha } from "./erros";
import type { CultoDaMinhaEscala, CultoLigadoAEscala, LeituraDaFolha, OrdemParaCopiar } from "./tipos";

async function consultar<T>(nome: string, argumentos?: Record<string, string>): Promise<T | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(nome, argumentos);
  if (error) {
    console.error(`[folha do culto] falha em ${nome}`, error.code);
    throw new Error(mensagemDoErroDaFolha(error.message));
  }
  return data as T | null;
}

// O banco responde com o mesmo valor para folha inexistente e sem acesso.
export async function lerFolha(id: string): Promise<LeituraDaFolha | null> {
  if (!idValido(id)) return null;
  return consultar<LeituraDaFolha>("ler_folha_culto", { p_ocorrencia: id });
}

export async function cultoDaEscala(id: string): Promise<CultoLigadoAEscala | null> {
  if (!idValido(id)) return null;
  return consultar<CultoLigadoAEscala>("culto_da_escala", { p_escala: id });
}

export async function cultosDasMinhasEscalas(): Promise<CultoDaMinhaEscala[]> {
  return (await consultar<CultoDaMinhaEscala[]>("cultos_das_minhas_escalas")) ?? [];
}

export async function podeVerFolha(id: string): Promise<boolean> {
  if (!idValido(id)) return false;
  return (await consultar<boolean>("pode_ver_folha", { p_ocorrencia: id })) === true;
}

export async function listarOrdensParaCopiar(): Promise<OrdemParaCopiar[]> {
  return (await consultar<OrdemParaCopiar[]>("listar_ordens_para_copiar")) ?? [];
}
