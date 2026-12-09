"use server";
// Ações de LEITURA de estudos (a gestão tem as suas em `gerenciar/acoes.ts`).
import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import { alternarConclusaoNoBanco, type AcaoConclusao, type ResultadoConclusao } from "@/lib/progresso/alternar";
import { validarId } from "@/lib/estudos/validacao";
import { consultarOembed } from "@/lib/estudos/youtube";

export type SituacaoDoVideo = "disponivel" | "indisponivel" | "inconclusivo";

/**
 * Chamada quando a pessoa toca em "Assistir": confere DE NOVO, pelo servidor, que o vídeo continua disponível no YouTube
 * (o aparelho dela só fala com o YouTube depois, se a resposta permitir). Lê o bloco COM A SESSÃO dela: sem permissão,
 * bloco que não é de vídeo ou que não existe dão a MESMA resposta que um vídeo removido (`indisponivel`), sem distinguir.
 */
export async function verificarVideoParaAssistir(estudoId: string, blocoId: string): Promise<{ situacao: SituacaoDoVideo }> {
  const estudo = validarId(estudoId);
  const bloco = validarId(blocoId);
  if (!estudo.ok || !bloco.ok) return { situacao: "indisponivel" };
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("blocos_estudo")
    .select("tipo, video_id")
    .eq("id", bloco.valor)
    .eq("estudo_id", estudo.valor)
    .maybeSingle();
  if (error || !data || data.tipo !== "video" || !data.video_id) return { situacao: "indisponivel" };
  const r = await consultarOembed(data.video_id);
  return { situacao: r.situacao };
}

/**
 * Marca ou desmarca a conclusão do estudo para a PESSOA LOGADA (feature 017). A regra de quem pode concluir o quê é do banco
 * (`marcar_conclusao_estudo`): estudo inexistente, em rascunho, arquivado ou de outro ministério dão o mesmo erro. Nunca devolve
 * `ok` se o banco não guardou.
 */
export async function alternarConclusao(estudoId: string, acao: AcaoConclusao): Promise<ResultadoConclusao> {
  const supabase = await criarClienteServidor();
  const r = await alternarConclusaoNoBanco(supabase, estudoId, acao);
  if (r.ok) {
    // O resumo "X de Y" e as listas mudaram.
    revalidatePath("/estudos");
    revalidatePath("/estudos/meu-progresso");
    revalidatePath("/inicio");
  }
  return r;
}
