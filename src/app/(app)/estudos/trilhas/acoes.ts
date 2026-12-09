"use server";
// Server Actions das trilhas de estudo (feature 019). A regra de verdade (quem pode, escopo, limites, estados, versão) está nas funções SQL; aqui se valida a
// FORMA, se repassa e se traduz o erro. Devolvem `{ ok: true, ... }` ou `{ ok: false, erro }` (a tela nunca perde o que a pessoa escreveu).
// Nenhuma recebe ou guarda dado de pessoa: trilha é conteúdo da igreja.
import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { ResultadoAcao } from "@/lib/estudos/resultado-acao";
import { codigoDoErro, mensagemDeErroTrilha } from "@/lib/trilhas/erros";
import { validarDescricao, validarEscopo, validarId, validarNome, validarPassos, validarVersao } from "@/lib/trilhas/validacao";

function atualizarTelas(id?: string) {
  revalidatePath("/estudos/trilhas");
  revalidatePath("/estudos/trilhas/gerenciar");
  revalidatePath("/estudos/[id]", "page");
  revalidatePath("/inicio");
  if (id) {
    revalidatePath(`/estudos/trilhas/${id}`);
    revalidatePath(`/estudos/trilhas/gerenciar/${id}`);
  }
}

export type EntradaSalvarTrilha = {
  /** Ausente na criação. */
  id?: string;
  /** Só na criação: "geral" ou o id do ministério. Na edição o escopo não muda e este campo é ignorado. */
  escopo?: string;
  /** A versão que a tela viu (na edição). */
  versao?: number;
  nome: string;
  descricao: string;
  passos: unknown;
};

type Salvo = { id: string; versao: number };
type ErroDeAcao = Extract<ResultadoAcao, { ok: false }>;
const falha = (erro: string, extra: Partial<ErroDeAcao> = {}): ErroDeAcao => ({ ok: false, erro, ...extra });

function lerSalvo(data: unknown): Salvo | null {
  const r = data as { id?: unknown; versao?: unknown } | null;
  return r && typeof r.id === "string" && typeof r.versao === "number" ? { id: r.id, versao: r.versao } : null;
}

/** Cria (sem `id`) ou substitui o conteúdo INTEIRO da trilha (dados e passos), de forma atômica. Devolve o id e a versão nova. */
export async function salvarTrilha(entrada: EntradaSalvarTrilha): Promise<ResultadoAcao<Salvo>> {
  let id: string | null = null;
  let ministerio: string | null = null;
  let versao: number | null = null;
  if (entrada.id) {
    const lido = validarId(entrada.id);
    if (!lido.ok) return falha("Trilha não encontrada.");
    id = lido.valor;
    const v = validarVersao(entrada.versao);
    if (!v.ok) return falha(v.mensagem);
    versao = v.valor;
  } else {
    const escopo = validarEscopo(entrada.escopo);
    if (!escopo.ok) return falha(escopo.mensagem, { campo: "escopo" });
    ministerio = escopo.valor;
  }
  const nome = validarNome(entrada.nome);
  if (!nome.ok) return falha(nome.mensagem, { campo: "titulo" });
  const descricao = validarDescricao(entrada.descricao);
  if (!descricao.ok) return falha(descricao.mensagem, { campo: "resumo" });
  const passos = validarPassos(entrada.passos);
  if (!passos.ok) return falha(passos.mensagem);

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("salvar_trilha", {
    p_id: id as string,
    p_ministerio: ministerio as string,
    p_nome: nome.valor,
    p_descricao: descricao.valor,
    p_passos: passos.valor as never,
    p_versao: versao as number,
  });
  if (error) return falha(mensagemDeErroTrilha(error), { codigo: codigoDoErro(error) });
  const salvo = lerSalvo(data);
  if (!salvo) return falha("Não foi possível salvar a trilha. Tente de novo.");
  atualizarTelas(salvo.id);
  return { ok: true, ...salvo };
}

export type AcaoDeEstadoTrilha = "publicar" | "arquivar" | "reativar";
const FUNCAO_DO_ESTADO = { publicar: "publicar_trilha", arquivar: "arquivar_trilha", reativar: "reativar_trilha" } as const;

/** Muda o estado da trilha (a regra de quem pode e de qual estado para qual é do banco), com a versão que a tela viu. */
export async function mudarEstadoTrilha(id: string, versao: number, acao: AcaoDeEstadoTrilha): Promise<ResultadoAcao<Salvo>> {
  const lido = validarId(id);
  const v = validarVersao(versao);
  if (!lido.ok) return falha("Trilha não encontrada.");
  if (!v.ok) return falha(v.mensagem);
  if (!Object.hasOwn(FUNCAO_DO_ESTADO, acao)) return falha("Ação desconhecida.");
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(FUNCAO_DO_ESTADO[acao], { p_id: lido.valor, p_versao: v.valor });
  atualizarTelas(lido.valor);
  if (error) return falha(mensagemDeErroTrilha(error), { codigo: codigoDoErro(error) });
  const salvo = lerSalvo(data);
  return salvo ? { ok: true, ...salvo } : falha("Não foi possível concluir. Tente de novo.");
}

/** Exclusão da trilha (a confirmação é da tela). NÃO exclui estudos nem conclusões. */
export async function excluirTrilha(id: string): Promise<ResultadoAcao> {
  const lido = validarId(id);
  if (!lido.ok) return falha("Trilha não encontrada.");
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("excluir_trilha", { p_id: lido.valor });
  if (error) return falha(mensagemDeErroTrilha(error), { codigo: codigoDoErro(error) });
  atualizarTelas(lido.valor);
  return { ok: true };
}

/** Marca ou desmarca "Comece por aqui" (só o administrador; o banco confere). */
export async function marcarComecePorAqui(id: string, marcar: boolean): Promise<ResultadoAcao> {
  const lido = validarId(id);
  if (!lido.ok) return falha("Trilha não encontrada.");
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("marcar_comece_por_aqui", { p_trilha: lido.valor, p_marcar: marcar === true });
  if (error) return falha(mensagemDeErroTrilha(error), { codigo: codigoDoErro(error) });
  atualizarTelas(lido.valor);
  return { ok: true };
}
