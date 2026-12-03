// Leituras do VISITANTE (feature 008): chamam as funções públicas do banco por um cliente SEM sessão.
// Aqui NÃO há regra de "o que é público": quem decide é o banco (`informativo_esta_publico`, por dentro das
// funções). Esta camada só chama e devolve tipos com os campos do contrato; se a regra mudar, muda lá.
// Leituras dinâmicas, sem cache de dados: retirar um informativo vale na próxima abertura (≤ 5 minutos).
import { cache } from "react";
import { criarClienteAnonimo } from "@/lib/supabase/anonimo";
import { ehUuid } from "@/lib/informativos/url-publica";

/** Erro com mensagem segura; o detalhe técnico vai só para o log do servidor. */
export class ErroConsultaPublica extends Error {
  constructor() {
    super("Não foi possível carregar os informativos agora.");
    this.name = "ErroConsultaPublica";
  }
}

/** Um item da lista pública (só os campos do contrato: nada de ministério, autor, validade ou situação). */
export type ItemPublico = {
  id: string;
  titulo: string;
  /** Até 400 caracteres do texto; o corte final (~160) é de `gerarTrecho`. */
  trecho: string;
  publicado_em: string;
  imagem_alt: string | null;
  imagem_versao: string | null;
};

/** Um informativo público lido por inteiro. */
export type InformativoPublico = {
  id: string;
  titulo: string;
  texto: string;
  publicado_em: string;
  editado_em: string | null;
  imagem_alt: string | null;
  imagem_versao: string | null;
};

export type PaginaPublica = { itens: ItemPublico[]; temMais: boolean };

/** Lista os informativos públicos. Pede um a mais que o limite para saber se há "Carregar mais". */
export async function listarPublicos(limite: number): Promise<PaginaPublica> {
  const supabase = criarClienteAnonimo();
  const { data, error } = await supabase.rpc("listar_informativos_publicos", { p_limite: limite + 1 });
  if (error) {
    console.error("[informativos-publicos] falha ao listar", error.message);
    throw new ErroConsultaPublica();
  }
  const linhas = (data ?? []) as ItemPublico[];
  return { itens: linhas.slice(0, limite), temMais: linhas.length > limite };
}

/**
 * Lê um informativo público; `null` para qualquer caso "não público" (não existe, rascunho, ministério,
 * arquivado, vencido...). Id que não é UUID devolve `null` SEM consultar o banco. Embrulhada em `cache` do
 * React: a página e os metadados da prévia usam uma só consulta por requisição.
 */
export const lerPublico = cache(async (id: string): Promise<InformativoPublico | null> => {
  if (!ehUuid(id)) return null;
  const supabase = criarClienteAnonimo();
  const { data, error } = await supabase.rpc("ler_informativo_publico", { p_id: id });
  if (error) {
    console.error("[informativos-publicos] falha ao ler", error.message);
    throw new ErroConsultaPublica();
  }
  const linhas = (data ?? []) as InformativoPublico[];
  return linhas[0] ?? null;
});

/**
 * Teto do que a retirada de um informativo público pode demorar para sumir de qualquer cópia guardada (RF-015):
 * 5 minutos. A lista e a leitura não têm cache nenhum; só a IMAGEM é guardada, e a soma abaixo respeita o teto.
 */
export const TEMPO_MAXIMO_DE_CACHE_SEGUNDOS = 300;

/**
 * Cache da imagem pública: a rede de distribuição (CDN) guarda por 4 minutos (`s-maxage=240`) e o navegador por
 * mais 1 (`max-age=60`): na pior hipótese, uma cópia vive 240 + 60 = 300 s, que é o teto. Cada imagem nova muda o
 * `?v=` do endereço, então trocar a imagem não depende de esperar o cache.
 */
export const CACHE_CONTROL_IMAGEM_PUBLICA = "public, max-age=60, s-maxage=240";

/**
 * Lê os bytes da imagem de um informativo público; `null` para tudo que não seja imagem pública (não público,
 * sem imagem, id ou tamanho inválidos). `id` e `tamanho` são validados ANTES de consultar o banco.
 * Usa `fetch` direto na API (e não o `supabase-js`) porque o PostgREST só entrega os bytes crus com
 * `Accept: application/octet-stream`, e o `supabase-js` leria o corpo como texto, estragando o binário.
 */
export async function lerImagemPublica(id: string, tamanho: "leitura" | "miniatura"): Promise<Buffer | null> {
  if (!ehUuid(id) || (tamanho !== "leitura" && tamanho !== "miniatura")) return null;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  let resposta: Response;
  try {
    resposta = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/ler_imagem_informativo_publica`, {
      method: "POST",
      headers: {
        apikey: chave,
        Authorization: `Bearer ${chave}`,
        "Content-Type": "application/json",
        Accept: "application/octet-stream",
      },
      body: JSON.stringify({ p_id: id, p_tamanho: tamanho }),
      cache: "no-store",
    });
  } catch (erro) {
    console.error("[informativos-publicos] falha ao ler imagem", erro);
    throw new ErroConsultaPublica();
  }
  if (!resposta.ok) {
    console.error("[informativos-publicos] falha ao ler imagem", resposta.status);
    throw new ErroConsultaPublica();
  }
  const bytes = Buffer.from(await resposta.arrayBuffer());
  // Nulo do banco: corpo vazio (204) ou o literal `null`.
  if (bytes.length === 0 || bytes.toString("utf8") === "null") return null;
  return bytes;
}
