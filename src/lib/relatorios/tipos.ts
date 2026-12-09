// Formatos que as funções `relatorio_*` do banco devolvem (specs/020-relatorios-lideranca/contracts/banco-rpc.md). Percentuais são inteiros ou `null` sem base.
export type Resumo = {
  escalas: { publicadas: number; canceladas: number; rascunho: number };
  vagas: { total: number; preenchidas: number; sem_pessoa: number; percentual: number | null };
  respostas: {
    confirmadas: number;
    pendentes: number;
    recusadas: number;
    confirmadas_pct: number | null;
    pendentes_pct: number | null;
    recusadas_pct: number | null;
  };
  trocas: { feitos: number; resolvidos: number; em_aberto: number; recusados: number };
  pessoas: { ativos: number; pedidos_pendentes: number; entradas: number; saidas: number };
};

export type Pendencia = {
  escala_id: string;
  ministerio_id: string;
  data: string;
  horario: string;
  evento: string;
  vagas_sem_pessoa: number;
  respostas_pendentes: number;
};

export type ConsultaDisponibilidade = {
  consulta_id: string;
  titulo: string;
  aberta: boolean;
  percentual_respondido: number | null;
  faltam: number | null;
};

/** Totais de um estudo ou trilha: só contagens, ou `suficiente: false` (poucas pessoas). */
export type TotalConclusao = { suficiente: false } | { suficiente: true; concluiram: number; com_acesso: number };
export type TotalQuiz = { suficiente: false } | { suficiente: true; pessoas: number; media_percentual: number };

export type Estudos = {
  estudos: { id: string; titulo: string; total: TotalConclusao }[];
  trilhas: { id: string; nome: string; total: TotalConclusao | { indisponivel: true } }[];
  quizzes: { estudo_id: string; titulo: string; total: TotalQuiz }[];
};

/** A única informação por pessoa dos relatórios: só na tela, nunca na planilha nem na impressão. */
export type LinhaEquilibrio = { nome: string; vezes: number };

export type LinhaVisaoGeral = {
  ministerio_id: string;
  nome: string;
  vagas_preenchidas: number;
  vagas_total: number;
  respostas_pendentes: number;
  trocas_em_aberto: number;
};

/** Um escopo: o id de um ministério ou "todos" (só administrador). */
export type Escopo = string;
export const ESCOPO_TODOS = "todos";

export type Pedido = { escopo: Escopo; chave: string; de: string; ate: string };

/** O que o bloco "resumo" da rota de dados devolve. */
export type RespostaResumo = { de: string; ate: string; resumo: Resumo } | { de: string; ate: string; visaoGeral: LinhaVisaoGeral[] };
/** O que o bloco "detalhes" devolve (vazio na visão geral). */
export type RespostaDetalhes = {
  pendencias: Pendencia[];
  disponibilidade: ConsultaDisponibilidade[];
  estudos: Estudos;
  equilibrio: LinhaEquilibrio[];
};
