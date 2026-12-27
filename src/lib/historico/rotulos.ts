// Rótulos em português claro para áreas, ações e tipos de item do histórico (029).
export const AREAS: Record<string, string> = {
  escalas: "Escalas",
  louvor: "Louvor",
  disponibilidade: "Disponibilidade",
  estudos: "Estudos",
  quiz: "Quiz",
  trilhas: "Trilhas",
  avisos: "Avisos",
  agenda: "Agenda",
  ministerios_equipe: "Ministérios e equipe",
  contas: "Contas e aprovações",
  perfil: "Perfil",
  notificacoes: "Notificações e preferências",
  relatorios: "Relatórios",
  historico: "Histórico",
};

/** Ações oferecidas no filtro (as demais existem no registro, mas se filtram pela área). */
export const ACOES_DO_FILTRO: Record<string, string> = {
  criou: "Criou",
  alterou: "Alterou",
  excluiu: "Excluiu",
  publicou: "Publicou",
  cancelou: "Cancelou",
  aprovou: "Aprovou",
  recusou: "Recusou",
  entrou: "Entrou",
};

export const ACOES: Record<string, string> = {
  ...ACOES_DO_FILTRO,
  arquivou: "Arquivou",
  baixou: "Baixou",
  gerou: "Gerou",
  limpou: "Limpou",
};

/** Verbo no passado, para a frase ("Maria excluiu o estudo ..."). */
export const VERBOS: Record<string, string> = {
  criou: "criou",
  alterou: "alterou",
  excluiu: "excluiu",
  publicou: "publicou",
  cancelou: "cancelou",
  arquivou: "arquivou",
  aprovou: "aprovou",
  recusou: "recusou",
  entrou: "entrou no app",
  baixou: "baixou",
  gerou: "gerou",
  limpou: "limpou",
};

/** Tipo de item com artigo ("o estudo", "a escala"). */
export const TIPOS: Record<string, string> = {
  aparelho: "o aparelho de notificações",
  aptidao: "a aptidão de função",
  aviso: "o aviso",
  consulta: "a consulta de disponibilidade",
  conta: "a conta",
  copia_dados: "a cópia de “Meus dados”",
  culto: "o culto",
  dados_conta: "os dados pessoais",
  dependencia: "a dependência entre pessoas",
  escala: "a escala",
  estudo: "o estudo",
  evento: "o evento",
  excecao_acumulo: "a exceção de acúmulo",
  excecao_lider: "a exceção do líder",
  funcao: "a função",
  geracao: "a geração de escalas",
  grupo: "o grupo familiar",
  integrante_grupo: "o integrante do grupo",
  ministerio: "o ministério",
  modelo_culto: "o modelo de culto",
  musica: "a música",
  participacao: "a participação no ministério",
  pedido_entrada: "o pedido de entrada",
  pedido_troca: "o pedido de troca",
  preferencias: "as preferências de notificação",
  quiz: "o quiz",
  resposta_escala: "a resposta de escala",
  restricao: "a restrição do mês",
  trilha: "a trilha",
  vaga: "a vaga da escala",
  versao_regras: "a versão das regras",
  planilha_relatorio: "a planilha dos relatórios",
  planilha_historico: "a planilha do histórico",
  entrada: "",
  limpeza: "os registros antigos",
};

export const rotuloDaArea = (area: string) => AREAS[area] ?? area;
export const rotuloDaAcao = (acao: string) => ACOES[acao] ?? acao;
export const NOME_CONTA_EXCLUIDA = "Conta excluída";
export const NOME_SISTEMA = "Sistema";
