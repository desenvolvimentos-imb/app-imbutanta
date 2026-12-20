// LEITURA DE CAPÍTULO NO SERVIDOR (feature 030, T071, ADR 0042). Só servidor: a pessoa autenticada pede UM capítulo; o texto vem da função
// `biblia_ler_capitulo` (a tabela `biblia_versiculos` não tem SELECT direto). Sem listagem, sem pacote e sem cache compartilhado: o resultado
// só é usado na renderização da própria requisição (páginas autenticadas são dinâmicas). Nada é logado.
import { criarClienteServidor } from "@/lib/supabase/server";

export type CapituloLido = { versao: string; revisao: string; livro: string; capitulo: number; atribuicao: string; unidades: { numero: number; texto: string }[] };
export type ResultadoDoCapitulo = { ok: true; capitulo: CapituloLido } | { ok: false; erro: "nao_autenticado" | "referencia_invalida" | "versao_indisponivel" | "falha" };

const ERROS = ["nao_autenticado", "referencia_invalida", "versao_indisponivel"] as const;

type Rpc = { rpc: (nome: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };

/** `cliente` injetável para teste; o padrão é o cliente do servidor com a sessão da pessoa. */
export async function lerCapitulo(versao: string, livro: string, capitulo: number, cliente?: Rpc): Promise<ResultadoDoCapitulo> {
  try {
    const supabase = cliente ?? ((await criarClienteServidor()) as unknown as Rpc);
    const { data, error } = await supabase.rpc("biblia_ler_capitulo", { p_versao: versao, p_livro: livro, p_capitulo: capitulo });
    if (error) return { ok: false, erro: ERROS.find((e) => error.message?.includes(e)) ?? "falha" };
    const c = data as CapituloLido | null;
    return c && Array.isArray(c.unidades) ? { ok: true, capitulo: c } : { ok: false, erro: "falha" };
  } catch {
    return { ok: false, erro: "falha" };
  }
}
