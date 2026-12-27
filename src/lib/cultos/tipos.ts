// O culto como centro (031). Espelham o retorno das funções do banco: specs/031-culto-como-centro/contracts/banco-rpc.md.

import type { Ocorrencia } from "@/lib/agenda/tipos";

export type SituacaoDaEquipe = "definida" | "indefinida" | "nao_serve";
export type PessoaNoCulto = { nome: string; funcoes: string[]; eu: boolean };
export type EquipeDoCulto = { ministerio_id: string; nome: string; situacao: SituacaoDaEquipe; pessoas: PessoaNoCulto[] };

export type DadosDoCulto = {
  ocorrencia_id: string;
  evento_id: string;
  titulo: string;
  tipo: "culto";
  data: string;
  hora_inicio: string | null;
  hora_fim: string | null;
  dia_inteiro: boolean;
  local: string;
  ministerio_nome: string | null;
  descricao: string;
  link: string;
  cancelada: boolean;
  repeticao: Ocorrencia["repeticao"];
  so_lideranca: boolean;
  editado_em: string | null;
};

export type PaginaDoCulto = {
  culto: DadosDoCulto;
  /** Administrador ou ministério responsável. */
  organizo: boolean;
  equipes: EquipeDoCulto[];
  observacoes: string;
  anterior: string | null;
  proximo: string | null;
};

export type ProximoCulto = {
  ocorrencia_id: string;
  titulo: string;
  data: string;
  hora_inicio: string | null;
  funcoes: { ministerio: string; funcao: string }[];
};

export type PendenciaDaEquipe = { ministerio_id: string; nome: string; sem_escala: boolean; vagas_vazias: number; sem_resposta: number };
export type CultoComPendencias = { ocorrencia_id: string; titulo: string; data: string; hora_inicio: string | null; equipes: PendenciaDaEquipe[]; total_equipes: number; sem_ordem: boolean; sem_pregador: boolean; sem_musicas: boolean };

export type EquipeConfigurada = { id: string; nome: string; serve: boolean; organiza: boolean };

export type CultoParaEscala = { ocorrencia_id: string; titulo: string; data: string; hora_inicio: string | null };
export type CultoDaEscala = { escala_id: string; ocorrencia_id: string; titulo: string; cancelado: boolean; pode_ver: boolean };

export const MAX_OBSERVACOES_CULTO = 1000;
