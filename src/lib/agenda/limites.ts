// Limites da Agenda (feature 024). O banco é quem decide (restrições das tabelas e `criar_evento`/`editar_evento`); estes números servem para a tela
// mostrar o limite e para o teste conferir que os dois lados concordam (tests/unit/agenda-limites.test.ts).

export const MAX_TITULO = 80;
export const MAX_LOCAL = 120;
export const MAX_DESCRICAO = 2000;
export const MAX_LINK = 300;
/** Ocorrências por evento que se repete (teto de segurança: semanal por um ano dá 53). */
export const MAX_OCORRENCIAS = 60;
/** Dias da lista por "página" e do cartão da tela inicial. */
export const DIAS_LISTA = 30;
export const DIAS_CARTAO_INICIO = 14;
export const ITENS_CARTAO_INICIO = 3;
/** Quantos títulos cada dia mostra na grade do computador antes do "+N". */
export const TITULOS_POR_DIA = 3;
