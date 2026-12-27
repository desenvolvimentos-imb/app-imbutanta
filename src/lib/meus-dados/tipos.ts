// Tipos de "Meus dados" (specs/014-baixar-meus-dados). A resposta espelha o JSON de `meus_dados()` (data-model.md); o documento é o modelo único
// de que partem a tela, o arquivo de leitura e o arquivo estruturado (ADR 0023).

/** Resposta da função `meus_dados()` do banco: só dados da própria pessoa. */
export type RespostaMeusDados = {
  conta: {
    nome: string;
    email: string;
    sexo: "masculino" | "feminino" | null;
    telefone: string | null;
    telefone_pais: string | null;
    papel: string;
    situacao: string;
    criado_em: string;
    maioridade_confirmada_em: string | null;
    ultimo_download_em: string | null;
  };
  ministerios: {
    participacoes: { ministerio: string; papel: string; desde: string }[];
    pedidos: { ministerio: string; situacao: string; criado_em: string; decidido_em: string | null }[];
  };
  escalas: {
    vagas: { evento: string; data: string; horario: string; ministerio: string; funcao: string; rotulo: string; situacao_escala: string }[];
    respostas: { evento: string; data: string; ministerio: string; resposta: string; motivo: string; respondida_em: string }[];
    trocas: { lado: string; situacao: string; criado_em: string; evento: string; data: string; ministerio: string }[];
  };
  disponibilidade: {
    respostas: {
      consulta: string;
      ministerio: string;
      data: string;
      resposta: string;
      atualizada_em: string;
      preenchida_por_lider: boolean;
    }[];
    observacoes: { consulta: string; ministerio: string; texto: string; atualizada_em: string }[];
  };
  quiz: { tentativas: { estudo: string; acertos: number; total: number; criado_em: string }[] };
  progresso: { conclusoes: { estudo: string; concluido_em: string }[] };
  agenda: {
    reacoes: { evento: string; data: string; emoji: string; criado_em: string }[];
    presencas: { evento: string; data: string; resposta: string; criado_em: string }[];
    eventos: { titulo: string; primeira_data: string; criado_em: string }[];
    /** Cultos em que a pessoa prega ou é responsável por um momento (032). */
    cultos: { evento: string; data: string; participacao: string }[];
  };
  conteudos: {
    avisos: { titulo: string; criado_em: string }[];
    estudos: { titulo: string; criado_em: string }[];
    quizzes: { estudo: string; criado_em: string }[];
  };
  notificacoes: {
    notificacoes: { categoria: string; tipo: string; dados: Record<string, string>; criado_em: string; lido_em: string | null; resolvido_em: string | null }[];
  };
  preferencias_notificacoes: {
    lembrete_escala: string | null;
    convite_recusado: boolean | null;
    convite_dispensado_em: string | null;
    preferencias: { categoria: string; canal: string; ligado: boolean }[];
  };
  aparelhos_notificacoes: { aparelhos: { nome: string; ativado_em: string; estado: string }[] };
  atividades: {
    total: number;
    registros: { criado_em: string; area: string; acao: string; tipo_item: string; nome_item: string | null; ministerio: string | null; campos: string[] }[];
  };
  /** Bíblia (030): só a decisão da pessoa sobre guardar marcações, posição e versão padrão; `null` = ainda não decidiu. */
  biblia: {
    consentimento: { decisao: "aceito" | "recusado" | "retirado"; versao_do_aviso: number; decidido_em: string } | null;
    versao_padrao: string | null;
    posicao: { versao: string; livro: string; capitulo: number } | null;
    /** Inclui as desmarcações retidas (`marcada: false`). */
    marcacoes: { versao: string; livro: string; capitulo: number; versiculo: number; marcada: boolean; momento: string }[];
  };
};

export type IdSecao = "conta" | "ministerios" | "escalas" | "disponibilidade" | "quiz" | "progresso" | "agenda" | "conteudos" | "notificacoes" | "preferencias_notificacoes" | "aparelhos_notificacoes" | "atividades" | "biblia";

/** Um dado: `valor` é o texto da tela e do arquivo de leitura; `bruto` é o valor do arquivo estruturado. */
export type Campo = { chave: string; rotulo: string; valor: string; bruto: string | number | boolean | null };

/** Um conjunto de dados de uma seção. `registro` tem uma só linha (ex.: a conta); `lista` tem várias (ex.: vagas). */
export type Bloco = { chave: string; titulo: string; tipo: "registro" | "lista"; itens: Campo[][]; vazio: string };

export type SecaoDoc = {
  id: IdSecao;
  titulo: string;
  paraQueServe: string;
  comoCorrigirOuApagar: string;
  blocos: Bloco[];
  /** Verdadeiro quando não há nada registrado em nenhum bloco. */
  vazia: boolean;
};

export type Documento = { secoes: SecaoDoc[]; ultimoDownloadEm: string | null };
