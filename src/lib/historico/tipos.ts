// Tipos do histórico de atividades (029). Espelham o que as funções do banco devolvem (`historico_linha`).
export type Mudanca = {
  campo: string;
  antes?: string | number | boolean | null;
  depois?: string | number | boolean | null;
  /** Valor sensível: só se mostra "alterou". */
  oculto?: boolean;
  /** Texto longo: só se mostra "alterou o texto". */
  texto?: boolean;
  /** O valor era uma pessoa; o banco já trocou o id pelo nome (ou "Conta excluída"). */
  pessoa?: boolean;
  excluida?: boolean;
};

export type LinhaDoHistorico = {
  id: number;
  criado_em: string;
  autor_id: string | null;
  autor_tipo: "pessoa" | "sistema" | "excluida";
  autor_nome: string | null;
  autor_papel: "administrador" | "lider" | "membro" | null;
  area: string;
  acao: string;
  tipo_item: string;
  item_id: string | null;
  nome_item: string | null;
  ministerio_id: string | null;
  ministerio_nome: string | null;
  alvo_nome: string | null;
  tem_alvo: boolean;
  alvo_excluido: boolean;
  resumo: Record<string, unknown> | null;
  mudancas: Mudanca[] | null;
  aparelho: string | null;
};

export type FiltroDoHistorico = {
  autor?: string;
  area?: string;
  acao?: string;
  ministerio?: string;
  de?: string;
  ate?: string;
  texto?: string;
  item_tipo?: string;
  item_id?: string;
};

export type OpcoesDoHistorico = {
  autores: { id: string; nome: string }[];
  tem_sistema: boolean;
  ministerios: { id: string; nome: string }[];
  areas: string[];
};

export type InicioDoHistorico = { desde: string | null; meses_guarda: number };

export type Cursor = { criado: string; id: number };
export type PaginaDoHistorico = { linhas: LinhaDoHistorico[]; proximo: Cursor | null };

export const TAMANHO_DA_PAGINA = 30;
