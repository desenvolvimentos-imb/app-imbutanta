// IDENTIDADE E CRÉDITO DA BÍBLIA LIVRE (BLIVRE), versão de entrega da feature 030 (ADR 0043). Só metadados: nenhum texto bíblico.
// Licença CC BY 3.0 BR: exige crédito apropriado, link da licença e nenhuma restrição adicional; não sugere apoio dos autores.
// Texto de crédito = sugestão do README do tag 2018.2.0 (preserva nome, título, autores, fonte, URI e licença) + aviso de adaptação.
export const BLIVRE_VERSAO = "blivre-2018-tr";
export const BLIVRE_REVISAO = "2018.2.0-tr";
export const BLIVRE_NOME = "Bíblia Livre";

export const BLIVRE_LINKS = {
  fonte: "https://github.com/blivre/BibliaLivre/releases/tag/2018.2.0",
  licenca: "https://creativecommons.org/licenses/by/3.0/br/",
} as const;

export const BLIVRE_ATRIBUICAO =
  "Todas as Escrituras em português citadas são da Bíblia Livre (BLIVRE), Copyright © Diego Santos, Mario Sérgio, e Marco Teles, " +
  "http://sites.google.com/site/biblialivre/ - fevereiro de 2018. Licença Creative Commons Atribuição 3.0 Brasil " +
  "(http://creativecommons.org/licenses/by/3.0/br/). Reprodução permitida desde que devidamente mencionados fonte e autores. " +
  "Edição TR (release 2018.2.0). Adaptação: o texto foi convertido do formato VPL (um versículo por linha) para o banco de dados do app, sem alterar o conteúdo dos versículos.";

/** Campos do catálogo no banco (`biblia_catalogos`), usados pela migração gerada e conferidos por teste. */
export const BLIVRE_CATALOGO = {
  versao: BLIVRE_VERSAO,
  revisao: BLIVRE_REVISAO,
  nome: BLIVRE_NOME,
  edicao: "Fevereiro de 2018 (release 2018.2.0, commit a386942)",
  variante: "TR",
  licenca: "Creative Commons Atribuição 3.0 Brasil (CC BY 3.0 BR)",
  fonte: BLIVRE_LINKS.fonte,
  verificado_em: "2026-12-19",
  atribuicao: BLIVRE_ATRIBUICAO,
} as const;
