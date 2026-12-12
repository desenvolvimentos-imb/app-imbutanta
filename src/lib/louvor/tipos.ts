// Tipos do motor de geração de escalas do Louvor (specs/005-geracao-escalas-louvor).
// O motor é PURO: recebe o "retrato" do mês (DadosLouvor) e o pedido do líder (Pedido) e devolve o
// resultado, sem acessar banco, rede, relógio nem sorteio (contracts/motor-geracao.md).
// Datas são sempre texto ISO "AAAA-MM-DD" (calendário, sem fuso).

export type Sexo = "masculino" | "feminino";
export type TipoAptidao = "principal" | "secundaria";
/** "Sem resposta" não existe aqui: é a ausência da pessoa no mapa de respostas da data. */
export type RespostaDisponibilidade = "disponivel" | "indisponivel";
export type SituacaoEscala = "rascunho" | "publicada" | "cancelada";

// ===== Regras como dados =====

export type TipoRegra =
  | "elegibilidade"
  | "limite_participacoes"
  | "composicao_sexo"
  | "dependencia_pessoas"
  | "afinidade_familiar"
  | "excecao_acumulo"
  | "prioridade_preenchimento";

export type ClassificacaoRegra = "obrigatoria" | "preferencia";

export type Regra = {
  codigo: string;
  tipo: TipoRegra;
  classificacao: ClassificacaoRegra;
  /** Parâmetros do tipo (números, nomes de funções, listas); nunca pessoas. Validados em regras.ts. */
  parametros: Record<string, unknown>;
};

// A CLASSIFICAÇÃO só é lida pelo motor nos limites de participações (006, research.md decisão 3):
// obrigatória = teto rígido; preferência = busca o limite e pode ultrapassá-lo com justificativa.
// Nos demais tipos a classificação é fixa e definida pelo próprio tipo.

/**
 * Uma regra como o líder a vê no conjunto (versão vigente, em edição ou publicada, ou arquivo importado):
 * a regra do motor mais ordem de exibição, se está ativa, se é essencial e a observação do líder.
 */
export type RegraDoConjunto = Regra & {
  ordem: number;
  ativa: boolean;
  essencial: boolean;
  observacao: string | null;
  /** Contador do banco para detectar edição simultânea da mesma regra (0 em regras ainda não gravadas). */
  revisao: number;
};

// ===== Retrato do mês (entrada) =====

/** `ativa` ausente vale como ativa. Funções desativadas ficam no retrato só para os nomes de vagas antigas. */
export type Funcao = { id: string; nome: string; ativa?: boolean };

export type Aptidao = { funcaoId: string; tipo: TipoAptidao };

export type Pessoa = {
  id: string;
  nome: string;
  sexo: Sexo | null;
  aptidoes: Aptidao[];
};

export type GrupoFamiliar = { id: string; nome: string; integrantes: string[] };
/** "A (dependente) só é escalada quando B (requerida) também estiver escalada no mesmo culto." */
export type Dependencia = { dependenteId: string; requeridaId: string };
/** Pessoa autorizada a exercer as DUAS funções no mesmo culto. */
export type ExcecaoAcumulo = { pessoaId: string; funcaoA: string; funcaoB: string };

export type RestricaoMes =
  | { tipo: "funcao_proibida"; pessoaId: string; funcaoId: string }
  | { tipo: "funcao_em_datas"; pessoaId: string; funcaoId: string; datas: string[] }
  | { tipo: "limite_participacoes"; pessoaId: string; limitePreferido: number; limiteMaximo: number | null };

/** `id` é o identificador da vaga no banco (ausente em dados montados à mão); a edição manual a usa para trocar a pessoa. */
export type VagaEscala = { id?: string; funcaoId: string; rotulo: string; pessoaId: string | null };

/** Escala do mês NÃO cancelada (as canceladas nem entram no retrato). */
export type EscalaDoMes = {
  id: string;
  data: string;
  situacao: Exclude<SituacaoEscala, "cancelada">;
  vagas: VagaEscala[];
};

export type DataDaConsulta = {
  data: string;
  /** Só quem marcou; ausência = sem resposta (nunca "indisponível"). */
  respostas: Record<string, RespostaDisponibilidade>;
};

export type ConsultaDoMes = {
  id: string;
  titulo: string;
  aberta: boolean;
  /** Só as datas que caem no mês do retrato. */
  datas: DataDaConsulta[];
};

export type ExcecaoDoLider = { escalaId: string; pessoaId: string; regra: string };

export type DadosLouvor = {
  /** Data de hoje em Brasília (o motor nunca consulta o relógio). */
  hoje: string;
  /** Primeiro dia do mês de referência. */
  mes: string;
  regras: Regra[];
  funcoes: Funcao[];
  /** Só participantes ATIVOS. */
  pessoas: Pessoa[];
  grupos: GrupoFamiliar[];
  dependencias: Dependencia[];
  excecoesAcumulo: ExcecaoAcumulo[];
  restricoesMes: RestricaoMes[];
  escalas: EscalaDoMes[];
  /** Todas as consultas do ministério com datas no mês. Data fora de consulta: disponibilidade não avaliada. */
  consultas: ConsultaDoMes[];
  excecoesDoLider: ExcecaoDoLider[];
};

// ===== Pedido (entrada da geração) =====

export type MinistroDoMes = { pessoaId: string; data: string | null };

export type Pedido = {
  consultaId: string;
  datas: string[];
  evento: string;
  horario: string;
  ministros: MinistroDoMes[];
};

export type ProblemaDoPedido = { codigo: string; mensagem: string; detalhes?: Record<string, unknown> };

export type ResultadoValidacao = { erros: ProblemaDoPedido[]; alertas: ProblemaDoPedido[] };

// ===== Saída =====

export type VagaGerada = { funcaoId: string; rotulo: string; pessoaId: string | null };
export type EscalaGerada = { data: string; vagas: VagaGerada[] };

export type GravidadeLimitacao = "limitacao" | "decisao_do_lider";

/** Vaga ou regra que o gerador não conseguiu atender, com o motivo concreto em pt-BR. */
export type Limitacao = {
  data: string;
  vaga: string | null;
  regra: string | null;
  codigo: string;
  motivo: string;
  gravidade: GravidadeLimitacao;
};

/** Preferência que cedeu (ou item de conferência). `dados` alimenta o texto em textos.ts. */
export type Flexibilizacao = {
  codigo:
    | "acima_do_limite"
    | "familia_separada"
    | "audio_incompleto"
    | "requerida_sem_dependente";
  data: string | null;
  pessoaId: string | null;
  dados: Record<string, string | number | string[]>;
};

export type ResumoGeracao = {
  escalas: number;
  vagasEmAberto: number;
  limitacoes: number;
  datasPuladas: string[];
};

export type ResultadoGeracao = {
  escalas: EscalaGerada[];
  limitacoes: Limitacao[];
  flexibilizacoes: Flexibilizacao[];
  resumo: ResumoGeracao;
};

// ===== Verificação, relatório e conferência =====

/**
 * Código da regra descumprida. Os limites de participações (por função e por pessoa) usam o CÓDIGO DA
 * REGRA, que pode ser qualquer um (o líder cria regras de limite por função; 006), por isso o tipo
 * aceita texto livre além dos códigos fixos das demais regras.
 */
export type CodigoViolacao =
  | "elegibilidade"
  | "composicao_vocal"
  | "vocal3_complementar"
  | "uma_funcao_por_culto"
  | "dependencia_pessoas"
  | "restricao_mes"
  | (string & {});

export type Violacao = {
  codigo: CodigoViolacao;
  data: string;
  pessoaId: string | null;
  dados: Record<string, string | number | string[]>;
};

export type Verificacao = {
  violacoes: Violacao[];
  flexibilizacoes: Flexibilizacao[];
  /**
   * Escalas com as vagas da composição vocal (Ministro, Vocal 1, Vocal 2) e alguma delas vazia: a
   * composição de dois vocais femininos e um masculino não está formada, então o mês não pode ser
   * apresentado como "sem pendências". Fica à parte de `violacoes`: ninguém ocupa vaga indevida.
   */
  composicoesIncompletas: Violacao[];
  /** Vagas em aberto das escalas atuais (informativo; não é violação). */
  vagasEmAberto: { data: string; rotulo: string }[];
};

export type LinhaRelatorio = {
  pessoaId: string;
  nome: string;
  participacoes: number;
  observacoes: string;
};

export type SituacaoDoMes = "sem_pendencias" | "com_excecoes_do_lider" | "com_pendencias";
