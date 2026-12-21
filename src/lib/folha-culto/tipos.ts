export type CultoDaFolha = {
  ocorrencia_id: string;
  titulo: string;
  data: string;
  hora_inicio: string | null;
  hora_fim: string | null;
  dia_inteiro: boolean;
  local: string | null;
  cancelada: boolean;
  ministerio_nome: string | null;
};

export type VagaDaFolha = {
  funcao: string;
  rotulo: string | null;
  pessoa: { nome: string } | null;
  em_aberto: boolean;
  minha: boolean;
};

export type EscalaDaFolha = {
  id: string;
  ministerio_id: string;
  ministerio: string;
  evento: string;
  data: string;
  horario: string;
  divergente: boolean;
  vagas: VagaDaFolha[];
};

export type MomentoDoCulto = {
  posicao: number;
  titulo: string;
  duracao_minutos: number | null;
  observacao: string | null;
  responsavel: { tipo: "pessoa" | "texto"; nome: string } | null;
  meu: boolean;
};

export type OrdemDaFolha = {
  situacao: "em_edicao" | "publicada";
  momentos: MomentoDoCulto[];
};

export type LeituraDaFolha = {
  culto: CultoDaFolha;
  papel: "administrador" | "escalada";
  escalas: EscalaDaFolha[];
  ordem: OrdemDaFolha | null;
  ordem_publicada: boolean;
  edicao: {
    versao: number;
    momentos_ids: string[];
    pessoas: { id: string; nome: string }[];
    responsaveis: { posicao: number; perfil_id: string; escalada: boolean }[];
  } | null;
};

export type CultoLigadoAEscala = Pick<CultoDaFolha, "ocorrencia_id" | "titulo" | "data" | "hora_inicio" | "dia_inteiro"> & {
  cancelado: boolean;
  divergente: boolean;
  pode_ver_folha: boolean;
};

export type CultoDaMinhaEscala = {
  escala_id: string;
  ocorrencia_id: string;
  culto_cancelado: boolean;
  divergente: boolean;
};

export type OrdemParaCopiar = Pick<CultoDaFolha, "ocorrencia_id" | "titulo" | "data"> & {
  momentos: number;
  situacao: OrdemDaFolha["situacao"];
};
