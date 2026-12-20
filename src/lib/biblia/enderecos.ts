// ENDEREÇO DA LEITURA (feature 030): monta e valida os parâmetros canônicos de `/biblia` (`versao`, `livro`, `capitulo`,
// `versiculo` opcional). Valida TUDO contra o catálogo e nunca aceita destino externo: só devolve caminho interno `/biblia?...`.
import type { Catalogo } from "./catalogo";
import type { ReferenciaPedida } from "./validacao";

export type AlvoDeLeitura = { versao?: string; livro: string; capitulo: number; versiculo?: number; /** Último versículo do trecho citado (intervalo). */ versiculoFim?: number };

/** Caminho de "Abrir na Bíblia": primeiro trecho da referência; com versículo(s), o trecho citado (`versiculo` e, em intervalo, `ate`) é destacado. */
export function enderecoDaReferencia(ref: ReferenciaPedida, versao?: string): string {
  const t = ref.trechos[0];
  const p = new URLSearchParams();
  if (versao) p.set("versao", versao);
  p.set("livro", ref.livro);
  p.set("capitulo", String(t.capitulo));
  if (t.inicio !== undefined) p.set("versiculo", String(t.inicio));
  if (t.inicio !== undefined && t.fim !== undefined && t.fim > t.inicio) p.set("ate", String(t.fim));
  return `/biblia?${p.toString()}`;
}

const inteiroPositivo = (v: string | undefined): number | null => (v !== undefined && /^[1-9]\d{0,2}$/.test(v) ? Number(v) : null);

export type LeituraDoEndereco = { tipo: "alvo"; alvo: AlvoDeLeitura } | { tipo: "vazio" } | { tipo: "invalido" };

/**
 * Lê os parâmetros da URL. `vazio`: nenhum parâmetro (retomar posição). `invalido`: algum parâmetro existe mas não vale (mostrar
 * "referência indisponível" SEM salvar posição nova). Livro/capítulo/versículo precisam existir na versão pedida (ou em alguma
 * versão publicada, se a versão não veio).
 */
export function lerEndereco(params: Record<string, string | string[] | undefined>, catalogo: Catalogo): LeituraDoEndereco {
  const um = (k: string) => (Array.isArray(params[k]) ? params[k]![0] : (params[k] as string | undefined));
  const [versao, livro, cap, ver, ate] = [um("versao"), um("livro"), um("capitulo"), um("versiculo"), um("ate")];
  if ([versao, livro, cap, ver, ate].every((v) => v === undefined)) return { tipo: "vazio" };
  const capitulo = inteiroPositivo(cap);
  if (!livro || capitulo === null) return { tipo: "invalido" };
  const versiculo = ver === undefined ? undefined : inteiroPositivo(ver);
  if (versiculo === null) return { tipo: "invalido" };
  const fimBruto = ate === undefined ? undefined : inteiroPositivo(ate);
  if (fimBruto === null || (fimBruto !== undefined && (versiculo === undefined || fimBruto <= versiculo))) return { tipo: "invalido" };
  const versiculoFim = fimBruto;
  if (versao !== undefined) {
    const numeros = catalogo.numeros(versao, livro, capitulo);
    if (!numeros || (versiculo !== undefined && !numeros.includes(versiculo))) return { tipo: "invalido" };
  } else if (!catalogo.existeEmAlguma(livro, capitulo, versiculo)) {
    return { tipo: "invalido" };
  }
  return { tipo: "alvo", alvo: { ...(versao ? { versao } : {}), livro, capitulo, ...(versiculo !== undefined ? { versiculo } : {}), ...(versiculoFim !== undefined ? { versiculoFim } : {}) } };
}
