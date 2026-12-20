// QUE CAPÍTULO ABRIR (feature 030, T022/T049): decide versão, livro e capítulo da tela `/biblia`. Puro, sem banco e sem texto bíblico.
// Ordem: endereço pedido (referência) > posição guardada (a versão da posição prevalece) > preferência de versão > versão padrão do app.
// Sem aceite, quem chama NÃO passa posição nem preferência: a leitura abre na versão padrão do app e não retoma nada (B-02).
import { LIVROS, type Catalogo } from "./catalogo";
import type { AlvoDeLeitura } from "./enderecos";

/** Versão padrão do app quando não há escolha da pessoa: a BLIVRE TR, versão de entrega (ADR 0043). */
export const VERSAO_PADRAO_DO_APP = "blivre-2018-tr";

export type Abertura = { versao: string; livro: string; capitulo: number; versiculo?: number; versiculoFim?: number; origem: "endereco" | "posicao" | "preferencia" | "padrao" };

export type EntradaDeAbertura = {
  catalogo: Catalogo;
  versoes: readonly { id: string }[];
  alvo?: AlvoDeLeitura;
  posicao?: { versao: string; livro: string; capitulo: number } | null;
  preferencia?: string | null;
  padraoDoApp?: string;
};

/** Primeiro livro e capítulo da versão (início da leitura). `null` se a versão não tem estrutura. */
function inicioDa(catalogo: Catalogo, versao: string): { livro: string; capitulo: number } | null {
  for (const l of LIVROS) {
    const c = catalogo.capitulos(versao, l.id);
    if (c.length > 0) return { livro: l.id, capitulo: c[0] };
  }
  return null;
}

export function escolherAbertura(e: EntradaDeAbertura): Abertura | null {
  const publicada = (v: string | null | undefined): v is string => !!v && e.versoes.some((x) => x.id === v);
  const padrao = e.padraoDoApp ?? VERSAO_PADRAO_DO_APP;
  const versaoDeEscolha = (): { versao: string; origem: "preferencia" | "padrao" } | null =>
    publicada(e.preferencia) ? { versao: e.preferencia, origem: "preferencia" } : publicada(padrao) ? { versao: padrao, origem: "padrao" } : e.versoes[0] ? { versao: e.versoes[0].id, origem: "padrao" } : null;

  if (e.alvo) {
    const { alvo } = e;
    const candidatas = alvo.versao ? [alvo.versao] : [versaoDeEscolha()?.versao, ...e.versoes.map((v) => v.id)];
    const versao = candidatas.find((v): v is string => publicada(v) && !!e.catalogo.numeros(v, alvo.livro, alvo.capitulo));
    if (versao) return { versao, livro: alvo.livro, capitulo: alvo.capitulo, versiculo: alvo.versiculo, ...(alvo.versiculoFim !== undefined ? { versiculoFim: alvo.versiculoFim } : {}), origem: "endereco" };
  }
  const p = e.posicao;
  if (p && publicada(p.versao) && e.catalogo.numeros(p.versao, p.livro, p.capitulo)) return { versao: p.versao, livro: p.livro, capitulo: p.capitulo, origem: "posicao" };
  const escolha = versaoDeEscolha();
  if (!escolha) return null;
  const inicio = inicioDa(e.catalogo, escolha.versao);
  return inicio ? { versao: escolha.versao, ...inicio, origem: escolha.origem } : null;
}
