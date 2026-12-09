// A última escolha de escopo e período, lembrada SÓ no aparelho (feature 020, decisão D7). Nada vai ao servidor. A escolha guardada é conferida de novo contra
// os escopos que a pessoa pode ver agora: quem perdeu a liderança de um ministério (ou teve o ministério desativado) não reabre o relatório dele.
import { PERIODOS, validarPersonalizado } from "./periodo";

export const CHAVE_ESCOLHA = "imbutanta:relatorios:escolha";

export type Escolha = { escopo: string; periodo: string; de: string; ate: string };

/** O ponto de partida: o primeiro escopo permitido e "Este mês". */
export function escolhaPadrao(escoposPermitidos: readonly string[]): Escolha {
  return { escopo: escoposPermitidos[0] ?? "", periodo: "este-mes", de: "", ate: "" };
}

/** Devolve a escolha guardada se (e só se) ainda for permitida; senão, o padrão. */
export function validarEscolha(bruta: unknown, escoposPermitidos: readonly string[]): Escolha {
  const padrao = escolhaPadrao(escoposPermitidos);
  if (!bruta || typeof bruta !== "object") return padrao;
  const e = bruta as Record<string, unknown>;
  if (typeof e.escopo !== "string" || typeof e.periodo !== "string") return padrao;
  if (!escoposPermitidos.includes(e.escopo)) return padrao;
  if (!PERIODOS.some((p) => p.chave === e.periodo)) return padrao;
  const de = typeof e.de === "string" ? e.de : "";
  const ate = typeof e.ate === "string" ? e.ate : "";
  if (e.periodo === "personalizado" && !validarPersonalizado(de, ate).ok) return padrao;
  return { escopo: e.escopo, periodo: e.periodo, de, ate };
}

/** Lê do `localStorage` (que pode estar bloqueado ou com texto corrompido: nesses casos, o padrão). */
export function lerEscolha(escoposPermitidos: readonly string[], armazenamento: Pick<Storage, "getItem"> | null = tentarArmazenamento()): Escolha {
  try {
    const texto = armazenamento?.getItem(CHAVE_ESCOLHA);
    return validarEscolha(texto ? JSON.parse(texto) : null, escoposPermitidos);
  } catch {
    return escolhaPadrao(escoposPermitidos);
  }
}

export function gravarEscolha(escolha: Escolha, armazenamento: Pick<Storage, "setItem"> | null = tentarArmazenamento()): void {
  try {
    armazenamento?.setItem(CHAVE_ESCOLHA, JSON.stringify(escolha));
  } catch {
    // Sem armazenamento (modo privado, cota cheia): a escolha só não é lembrada.
  }
}

function tentarArmazenamento(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
