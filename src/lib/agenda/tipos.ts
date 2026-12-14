// Tipos da Agenda (feature 024). ESPELHAM os tipos do banco (`tipo_evento`, `repeticao_evento`, `emoji_reacao`, `resposta_presenca`) e a visão `agenda_leitura`.
import type { NomeDoIcone } from "@/components/base/Icone";

export const TIPOS_DE_EVENTO = ["culto", "reuniao", "estudo", "especial", "outro"] as const;
export type TipoEvento = (typeof TIPOS_DE_EVENTO)[number];

/** Ícone (da identidade visual, 028) e texto de cada tipo: o tipo NUNCA aparece só com cor nem só com o ícone. */
export const DADOS_DO_TIPO: Record<TipoEvento, { rotulo: string; icone: NomeDoIcone }> = {
  culto: { rotulo: "Culto", icone: "cruz" },
  reuniao: { rotulo: "Reunião", icone: "pessoas" },
  estudo: { rotulo: "Estudo", icone: "livro" },
  especial: { rotulo: "Evento especial", icone: "estrela" },
  outro: { rotulo: "Outro", icone: "calendario" },
};

export const REPETICOES = ["nao_repete", "semanal", "quinzenal", "mensal"] as const;
export type Repeticao = (typeof REPETICOES)[number];

export const ROTULO_DA_REPETICAO: Record<Repeticao, string> = {
  nao_repete: "Não repete",
  semanal: "Toda semana",
  quinzenal: "A cada 2 semanas",
  mensal: "Todo mês no mesmo dia",
};

export const EMOJIS = ["curtir", "amei", "orar", "celebrar", "sorriso"] as const;
export type EmojiReacao = (typeof EMOJIS)[number];

/**
 * As cinco reações. Os emojis são a EXCEÇÃO deliberada à regra "nunca emoji" do guia visual (ADR 0033): são o conteúdo da funcionalidade.
 * Ficam só aqui, sempre com o nome em texto (`nome`) e o texto para leitor de tela (`leitor`).
 */
export const REACOES: Record<EmojiReacao, { emoji: string; nome: string; leitor: string }> = {
  curtir: { emoji: "👍", nome: "Curtir", leitor: "Curtir" },
  amei: { emoji: "❤️", nome: "Amei", leitor: "Amei" },
  orar: { emoji: "🙏", nome: "Orar", leitor: "Vou orar" },
  celebrar: { emoji: "🎉", nome: "Celebrar", leitor: "Celebrar" },
  sorriso: { emoji: "😊", nome: "Sorriso", leitor: "Sorriso" },
};

export const RESPOSTAS_DE_PRESENCA = ["vou", "nao_vou"] as const;
export type RespostaPresenca = (typeof RESPOSTAS_DE_PRESENCA)[number];
export const ROTULO_DA_PRESENCA: Record<RespostaPresenca, string> = { vou: "Vou", nao_vou: "Não vou" };

/** Uma ocorrência como a visão `agenda_leitura` a devolve (datas e horas locais de Brasília). */
export type Ocorrencia = {
  ocorrencia_id: string;
  evento_id: string;
  titulo: string;
  tipo: TipoEvento;
  ministerio_id: string | null;
  ministerio_nome: string | null;
  local: string | null;
  link: string | null;
  descricao: string | null;
  /** AAAA-MM-DD */
  data: string;
  /** HH:MM ou HH:MM:SS */
  hora_inicio: string | null;
  hora_fim: string | null;
  dia_inteiro: boolean;
  cancelada: boolean;
  repeticao: Repeticao;
  repete_ate: string | null;
  so_lideranca: boolean;
  permite_reacoes: boolean;
  pede_presenca: boolean;
  editado_em: string | null;
  versao: number;
};
