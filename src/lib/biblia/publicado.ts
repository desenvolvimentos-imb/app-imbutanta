// VERSÕES PUBLICADAS (feature 030): a única porta por onde o app sabe quais versões existem. Hoje: a BLIVRE TR (Bíblia Livre, CC BY 3.0 BR; ADR 0043).
// NVI e NTLH são extensões futuras sob permissão dos titulares (gate G-NVI-NTLH, ADR 0042) e NÃO estão aqui. Só estrutura (números) e crédito: o texto
// vem do banco, um capítulo por vez, só para pessoa autenticada (`capitulo-servidor.ts`). O catálogo do banco recebe a mesma revisão na migração
// `20261219120010_biblia_blivre_catalogo.sql` (gerada junto com `estrutura-blivre.ts`).
import { BLIVRE_ATRIBUICAO, BLIVRE_LINKS, BLIVRE_NOME, BLIVRE_VERSAO } from "./blivre";
import { criarCatalogo, type Catalogo, type EstruturaVersao } from "./catalogo";
import { ESTRUTURA_BLIVRE } from "./estrutura-blivre";

export const ESTRUTURAS_PUBLICADAS: readonly EstruturaVersao[] = [ESTRUTURA_BLIVRE];

export const catalogoPublicado = (): Catalogo => criarCatalogo(ESTRUTURAS_PUBLICADAS);

export type LinkDeCredito = { rotulo: string; url: string };
export type IdentidadePublicada = { nome: string; atribuicao: string; links: readonly LinkDeCredito[] };

/** Nome, crédito (FR-004) e links clicáveis (fonte e licença) de cada versão publicada. */
export const IDENTIDADES_PUBLICADAS: Readonly<Record<string, IdentidadePublicada>> = {
  [BLIVRE_VERSAO]: {
    nome: BLIVRE_NOME,
    atribuicao: BLIVRE_ATRIBUICAO,
    links: [
      { rotulo: "Fonte: Bíblia Livre, release 2018.2.0", url: BLIVRE_LINKS.fonte },
      { rotulo: "Licença: Creative Commons Atribuição 3.0 Brasil", url: BLIVRE_LINKS.licenca },
    ],
  },
};

export const versoesPublicadas = (): ({ id: string } & IdentidadePublicada)[] =>
  ESTRUTURAS_PUBLICADAS.flatMap((e) => (IDENTIDADES_PUBLICADAS[e.versao] ? [{ id: e.versao, ...IDENTIDADES_PUBLICADAS[e.versao] }] : []));
