// Leituras e gravações de "Meus dados" feitas no SERVIDOR, sempre como a própria pessoa (a função do banco não aceita outra). Erros viram um
// resultado tipado com mensagem em português; o detalhe técnico vai só para o log do servidor (nunca o conteúdo da cópia).
import { criarClienteServidor } from "@/lib/supabase/server";
import type { RespostaMeusDados } from "./tipos";

/** Erro com mensagem segura para mostrar na tela. */
export class ErroMeusDados extends Error {
  constructor() {
    super("Não foi possível carregar os seus dados agora.");
    this.name = "ErroMeusDados";
  }
}

export async function lerMeusDados(): Promise<RespostaMeusDados> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("meus_dados");
  if (error || !data) {
    console.error("[meus-dados] falha ao ler os dados da pessoa", error?.code ?? "sem dados");
    throw new ErroMeusDados();
  }
  return data as unknown as RespostaMeusDados;
}

export type ResultadoRegistro =
  | { tipo: "liberado"; baixadoEm: string; limite: number }
  | { tipo: "limite"; liberadoEm: string; limite: number }
  | { tipo: "entrada_antiga" }
  | { tipo: "falha" };

export type FormatoCopia = "leitura" | "estruturado";

export function formatoValido(v: unknown): v is FormatoCopia {
  return v === "leitura" || v === "estruturado";
}

/** Chamada DEPOIS de a cópia estar pronta: confere entrada recente e limite por hora e grava a data (e só a data). */
export async function registrarDownload(formato: FormatoCopia): Promise<ResultadoRegistro> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("registrar_download_meus_dados", { p_formato: formato });
  if (error) {
    if (error.message === "entrada_antiga") return { tipo: "entrada_antiga" };
    console.error("[meus-dados] falha ao registrar o download", error.code ?? "sem codigo");
    return { tipo: "falha" };
  }
  const r = data as { liberado: boolean; baixado_em?: string; liberado_em?: string; limite: number } | null;
  if (!r) return { tipo: "falha" };
  if (r.liberado && r.baixado_em) return { tipo: "liberado", baixadoEm: r.baixado_em, limite: r.limite };
  if (!r.liberado && r.liberado_em) return { tipo: "limite", liberadoEm: r.liberado_em, limite: r.limite };
  return { tipo: "falha" };
}

/** Data e hora do último download, para a tela (null se nunca baixou). Já vem na resposta de `meus_dados()`; esta função existe só para clareza. */
export function ultimoDownload(r: RespostaMeusDados): string | null {
  return r.conta.ultimo_download_em;
}
