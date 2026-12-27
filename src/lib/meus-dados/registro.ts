// REGISTRO DE DADOS PESSOAIS (feature 014, ADR 0023): a lista ÚNICA, no repositório, de onde o app guarda dados ligados a uma pessoa e de se cada
// local entra na cópia de "Meus dados". Todas as tabelas do banco aparecem aqui, em um de dois lugares:
//   * LOCAIS: a tabela guarda (ou pode guardar) dados de pessoas; TODAS as colunas são classificadas;
//   * SEM_DADOS_PESSOAIS: a tabela não guarda dados de pessoas (com o motivo).
// O teste `tests/integration/registro-dados-pessoais.test.ts` compara este arquivo com o catálogo do banco e FALHA se uma tabela ou coluna nova não
// estiver classificada, de modo que nenhuma funcionalidade futura guarde dados pessoais sem decidir se eles entram na cópia.
//
// REGRA PARA QUEM CRIA UMA FUNCIONALIDADE (também no guia `docs/estrutura.md`, no `CONTRIBUTING.md` e na constituição): se ela guarda dados de pessoas,
// no MESMO PR: (1) classifique a tabela e as colunas aqui; (2) se entram na cópia, acrescente-os em `meus_dados()` (nova migração), em `documento.ts`
// e em `secoes.ts`; (3) atualize a página de privacidade. Contrato: specs/014-baixar-meus-dados/contracts/registro-dados-pessoais.md
import type { IdSecao } from "./tipos";

export type Coluna =
  /** Sai na cópia (direta ou indiretamente). `nota` explica o que sai, quando não é o valor da coluna. */
  | { entra: true; nota?: string }
  /** Não sai na cópia; o motivo é obrigatório. */
  | { entra: false; motivo: string }
  /** Não é dado de pessoa (identificador, carimbo de controle, conteúdo do ministério). */
  | { tecnica: true };

export type LocalPessoal = {
  /** Seção de "Meus dados" que recebe as colunas que entram (obrigatória se alguma entra). */
  secao?: IdSecao;
  /** Tabela de um serviço externo (auth.users): só as colunas listadas são conferidas, as demais são do serviço. */
  parcial?: boolean;
  colunas: Record<string, Coluna>;
};

const OPERACIONAL_LOUVOR = "classificação operacional do Louvor registrada por líderes para montar as escalas";
const OPERACIONAL_MINISTERIO = "classificação operacional registrada pelo líder para montar as escalas do ministério";
const AUTORIA = "autoria de ato de gestão (quem criou ou decidiu um registro de liderança); não é dado informado pela pessoa nem de uso dela";
const CREDENCIAL = "credencial ou identificador interno de autenticação; não é entregue por segurança";
const TEXTO_DE_GESTAO = "texto escrito pelo líder sobre o registro de gestão; pode citar outras pessoas";

const CONTROLE_BIBLIA = "controle técnico de sincronização da Bíblia (geração, revisão, relógio e identificador de operação); não revela nada além do que já sai na cópia e não tem sentido para a pessoa";

const E: Coluna = { entra: true };
const TEC: Coluna = { tecnica: true };
const nao = (motivo: string): Coluna => ({ entra: false, motivo });
/** Várias colunas técnicas de uma vez. */
const tec = (...nomes: string[]): Record<string, Coluna> => Object.fromEntries(nomes.map((n) => [n, TEC]));
/** Várias colunas com o mesmo motivo de "não entra". */
const naoEntram = (motivo: string, ...nomes: string[]): Record<string, Coluna> => Object.fromEntries(nomes.map((n) => [n, nao(motivo)]));

export const LOCAIS: Record<string, LocalPessoal> = {
  // ---- Conta ----
  "auth.users": {
    secao: "conta",
    parcial: true,
    colunas: {
      email: E,
      created_at: { entra: true, nota: "data de criação da conta" },
      encrypted_password: nao(CREDENCIAL),
      raw_user_meta_data: nao("metadados do cadastro (nome, sexo, telefone), já entregues pelas colunas de perfis e dados_pessoais"),
      last_sign_in_at: nao("registro interno do serviço de autenticação; o app não o usa"),
    },
  },
  perfis: {
    secao: "conta",
    colunas: {
      ...tec("id", "email_verificado", "cadastro_completo"),
      nome: E,
      email: E,
      situacao: E,
      papel: E,
      criado_em: E,
      decidido_por: nao(AUTORIA),
      decidido_em: nao(AUTORIA),
    },
  },
  dados_pessoais: {
    secao: "conta",
    colunas: {
      perfil_id: TEC,
      sexo: E,
      telefone_e164: E,
      telefone_pais: E,
      maioridade_confirmada_em: E,
      ...tec("atualizado_em"),
    },
  },
  downloads_meus_dados: {
    secao: "conta",
    colunas: { ...tec("id", "perfil_id", "formato"), baixado_em: { entra: true, nota: "só a data do último download" } },
  },
  // ---- Histórico de atividades (029) ----
  historico_atividades: {
    secao: "atividades",
    colunas: {
      ...tec("id", "autor_tipo", "item_id", "ministerio_id", "alvo_excluido", "resumo"),
      criado_em: { entra: true, nota: "data e hora de cada atividade" },
      autor_id: { entra: true, nota: "só as atividades feitas pela própria pessoa; o histórico geral é de quem administra ou lidera" },
      autor_papel: E,
      area: E,
      acao: E,
      tipo_item: E,
      nome_item: E,
      nome_busca: nao("cópia em minúsculas do nome do item, só para a busca da tela"),
      ministerio_nome: E,
      alvo_id: nao("pessoa afetada por uma atividade feita por OUTRA pessoa: a cópia traz só o que a própria pessoa fez, nunca o que fizeram sobre ela (privacidade de quem agiu)"),
      mudancas: { entra: true, nota: "só os nomes dos campos alterados; valores antes e depois não saem (nunca guardamos telefone, sexo, senhas, códigos ou chaves)" },
      aparelho: { entra: true, nota: "só a categoria (celular, computador), sem endereço de rede nem texto do navegador" },
    },
  },
  // ---- Bíblia no app (030) ----
  biblia_consentimentos: {
    secao: "biblia",
    colunas: {
      perfil_id: TEC,
      decisao: E,
      versao_do_aviso: E,
      decidido_em: E,
    },
  },
  biblia_estado_pessoal: {
    secao: "biblia",
    colunas: {
      pessoa_id: TEC,
      geracao: nao(CONTROLE_BIBLIA),
      revisao: nao(CONTROLE_BIBLIA),
      versao_padrao: { entra: true, nota: "só a versão escolhida de forma explícita; sem escolha, o padrão do app não é mostrado como preferência coletada" },
      preferencia_momento: nao(CONTROLE_BIBLIA),
      preferencia_sequencia: nao(CONTROLE_BIBLIA),
      preferencia_operacao: nao(CONTROLE_BIBLIA),
      posicao_versao: E,
      posicao_livro: E,
      posicao_capitulo: E,
      posicao_momento: nao(CONTROLE_BIBLIA),
      posicao_sequencia: nao(CONTROLE_BIBLIA),
      posicao_operacao: nao(CONTROLE_BIBLIA),
    },
  },
  biblia_marcacoes: {
    secao: "biblia",
    colunas: {
      pessoa_id: TEC,
      versao: E,
      livro: E,
      capitulo: E,
      versiculo: E,
      marcada: { entra: true, nota: "marcação ativa ou desmarcação retida para sincronização, explicada como tal na cópia" },
      momento: { entra: true, nota: "instante da ação, corrigido no aparelho" },
      sequencia: nao(CONTROLE_BIBLIA),
      operacao_id: nao(CONTROLE_BIBLIA),
      revisao: nao(CONTROLE_BIBLIA),
    },
  },
  administradores_iniciais: {
    colunas: { email: nao("lista de e-mails que viram administrador ao confirmar a conta; configuração do sistema, não dado de uso da pessoa") },
  },

  // ---- Ministérios ----
  participacoes_ministerio: {
    secao: "ministerios",
    colunas: { ...tec("ministerio_id", "perfil_id"), papel: E, desde: E, adicionado_por: nao(AUTORIA) },
  },
  pedidos_entrada_ministerio: {
    secao: "ministerios",
    colunas: {
      ...tec("id", "ministerio_id", "perfil_id", "origem_cadastro"),
      situacao: E,
      criado_em: E,
      decidido_em: E,
      decidido_por: nao(AUTORIA),
    },
  },

  // ---- Escalas ----
  vagas_escala: {
    secao: "escalas",
    colunas: { ...tec("id", "escala_id", "funcao_id", "ordem"), rotulo: E, perfil_id: TEC },
  },
  respostas_escala: {
    secao: "escalas",
    colunas: { ...tec("escala_id", "perfil_id"), resposta: E, motivo: E, respondida_em: E },
  },
  pedidos_troca: {
    secao: "escalas",
    colunas: {
      ...tec("id", "vaga_id", "escala_id", "respondido_em", "decidido_em"),
      solicitante_id: { entra: true, nota: "só o lado da pessoa (pediu ou foi indicada); a identidade da outra pessoa nunca sai" },
      indicada_id: { entra: true, nota: "só o lado da pessoa (pediu ou foi indicada); a identidade da outra pessoa nunca sai" },
      situacao: E,
      criado_em: E,
      decidido_por: nao(AUTORIA),
    },
  },
  escalas: {
    colunas: {
      ...tec("id", "ministerio_id", "evento", "data", "horario", "situacao", "criada_em", "atualizada_em", "cancelada_em", "ocorrencia_id"),
      observacao: nao(TEXTO_DE_GESTAO),
      criada_por: nao(AUTORIA),
    },
  },
  funcoes_ministerio: { colunas: { ...tec("id", "ministerio_id", "nome", "ativa", "criada_em", "desativada_em") } },
  aptidoes: {
    colunas: { ...tec("funcao_id"), perfil_id: nao(OPERACIONAL_MINISTERIO), tipo: nao(OPERACIONAL_MINISTERIO) },
  },

  // ---- Disponibilidade ----
  respostas_disponibilidade: {
    secao: "disponibilidade",
    colunas: {
      ...tec("data_id", "perfil_id"),
      resposta: E,
      atualizada_em: E,
      preenchida_por: { entra: true, nota: "só se foi um líder (sim ou não); quem preencheu nunca sai" },
    },
  },
  observacoes_disponibilidade: {
    secao: "disponibilidade",
    colunas: { ...tec("consulta_id", "perfil_id"), texto: E, atualizada_em: E },
  },
  consultas_disponibilidade: {
    colunas: {
      ...tec("id", "ministerio_id", "titulo", "prazo", "fechada", "criada_em", "atualizada_em"),
      mensagem: nao(TEXTO_DE_GESTAO),
      criada_por: nao(AUTORIA),
    },
  },
  datas_consulta: { colunas: { ...tec("id", "consulta_id", "ministerio_id", "data", "rotulo", "criada_em", "ocorrencia_id", "de_culto") } },

  // ---- Louvor (classificações operacionais; não entram, spec: definições) ----
  restricoes_mes: {
    colunas: {
      ...tec("id", "ministerio_id", "mes", "funcao_id", "criada_em"),
      ...naoEntram(OPERACIONAL_LOUVOR, "perfil_id", "tipo", "datas", "limite_preferido", "limite_maximo"),
      criada_por: nao(AUTORIA),
    },
  },
  excecoes_acumulo: {
    colunas: { ...tec("id", "ministerio_id"), ...naoEntram(OPERACIONAL_LOUVOR, "perfil_id", "funcao_a", "funcao_b") },
  },
  excecoes_do_lider: {
    colunas: {
      ...tec("id", "ministerio_id", "escala_id", "criada_em"),
      ...naoEntram(OPERACIONAL_LOUVOR, "perfil_id", "regra"),
      criada_por: nao(AUTORIA),
    },
  },
  grupos_familiares: { colunas: { ...tec("id", "ministerio_id"), nome: nao(OPERACIONAL_LOUVOR) } },
  integrantes_grupo: { colunas: { ...tec("grupo_id", "ministerio_id"), perfil_id: nao(OPERACIONAL_LOUVOR) } },
  dependencias_pessoas: {
    colunas: { ...tec("ministerio_id"), dependente_id: nao(OPERACIONAL_LOUVOR), requerida_id: nao(OPERACIONAL_LOUVOR) },
  },
  geracoes_escala: {
    colunas: {
      ...tec("ministerio_id", "consulta_id", "mes", "datas", "evento", "horario", "gerada_em", "versao_regras_id"),
      ...naoEntram(OPERACIONAL_LOUVOR, "ministros", "resumo"),
      gerada_por: nao(AUTORIA),
    },
  },
  limitacoes_geracao: {
    colunas: { ...tec("id", "ministerio_id", "data", "regra", "gravidade", "ordem"), ...naoEntram(OPERACIONAL_LOUVOR, "vaga", "motivo") },
  },
  versoes_regras: {
    colunas: {
      ...tec("id", "ministerio_id", "numero", "base_numero", "criada_em", "publicada_em", "revisao"),
      nota: nao(TEXTO_DE_GESTAO),
      criada_por: nao(AUTORIA),
      publicada_por: nao(AUTORIA),
    },
  },

  // ---- Conteúdos que a pessoa criou ----
  avisos: {
    secao: "conteudos",
    colunas: {
      ...tec("id", "ministerio_id", "texto", "situacao", "fixado", "publico", "validade", "publicado_em", "editado_em", "imagem_alt", "imagem_versao", "atualizado_em", "referencias_biblicas"),
      titulo: { entra: true, nota: "só o título e a data de criação; o texto é conteúdo da igreja" },
      criado_em: E,
      criado_por: { entra: true, nota: "define quais avisos aparecem como criados pela pessoa" },
    },
  },
  estudos: {
    secao: "conteudos",
    colunas: {
      ...tec("id", "ministerio_id", "titulo_busca", "resumo", "situacao", "publicado_em", "editado_em", "capa_id", "capa_alt", "atualizado_em"),
      titulo: { entra: true, nota: "só o título e a data de criação; o texto é conteúdo da igreja" },
      criado_em: E,
      criado_por: { entra: true, nota: "define quais estudos aparecem como criados pela pessoa" },
    },
  },
  quizzes: {
    secao: "conteudos",
    colunas: {
      ...tec("id", "estudo_id", "situacao", "versao", "atualizado_em"),
      criado_em: E,
      criado_por: { entra: true, nota: "define quais quizzes aparecem como criados pela pessoa" },
    },
  },
  imagens_pendentes_estudo: {
    colunas: { ...tec("id", "papel", "largura", "altura", "leitura", "miniatura", "criado_em"), criado_por: nao("envio temporário de imagem, apagado automaticamente") },
  },

  imagens_pendentes_quiz: {
    colunas: { ...tec("id", "largura", "altura", "leitura", "miniatura", "criado_em"), criado_por: nao("envio temporário de imagem do quiz, apagado automaticamente") },
  },

  // ---- Notificações (015) ----
  notificacoes: {
    secao: "notificacoes",
    colunas: {
      ...tec("id", "perfil_id", "link", "ministerio_id", "escala_id", "consulta_id", "aviso_id", "estudo_id", "pedido_troca_id", "pedido_entrada_id", "evento_id", "chave"),
      tipo: E,
      dados: { entra: true, nota: "só o que a mensagem mostra (datas, rótulos); nunca sexo, telefone nem dado que a pessoa não veja nas telas" },
      categoria: E,
      criado_em: E,
      lido_em: E,
      resolvido_em: E,
    },
  },
  preferencias_notificacao: {
    secao: "preferencias_notificacoes",
    colunas: { ...tec("perfil_id"), categoria: E, canal: E, ligado: E },
  },
  configuracoes_notificacao: {
    secao: "preferencias_notificacoes",
    colunas: { ...tec("perfil_id"), lembrete_escala: E, convite_dispensado_em: E, convite_recusado: E },
  },
  aparelhos_notificacao: {
    secao: "aparelhos_notificacoes",
    colunas: {
      ...tec("id", "perfil_id"),
      nome: E,
      ativado_em: E,
      estado: E,
      endpoint: nao("endereço técnico de contato do aparelho; funciona como uma chave de envio e não diz nada que a pessoa possa usar"),
      chave_p256dh: nao("chave técnica de criptografia do aparelho; não é entregue por segurança"),
      chave_auth: nao("segredo técnico de criptografia do aparelho; não é entregue por segurança"),
      ultimo_teste_em: nao("controle interno do limite de notificações de teste; não é dado de uso da pessoa"),
    },
  },
  entregas_notificacao: {
    colunas: {
      ...tec("notificacao_id", "enviar_apos", "enviada_em"),
      canal: nao("controle de envio da notificação no aparelho; a notificação em si já está na cópia"),
    },
  },

  // ---- Progresso dos estudos (017) ----
  // Finalidade: ajudar a própria pessoa a acompanhar o que estudou e permitir à liderança ver só TOTAIS (sem nomes, com 5 ou mais pessoas com acesso).
  // Só a dona lê; não alimenta notificações, relatórios nominais nem rankings (specs/017-conclusao-progresso-estudos, RF-022 a RF-026).
  conclusoes_estudo: {
    secao: "progresso",
    colunas: { ...tec("estudo_id", "pessoa_id"), concluido_em: { entra: true, nota: "título do estudo (se a pessoa ainda pode lê-lo) e data da conclusão; finalidade: acompanhar os próprios estudos" } },
  },

  // ---- Agenda da igreja (024) ----
  // Reações e confirmações de presença são da própria pessoa; só ela as vê com o evento e a data (a lista de quem reagiu/foi é exibida aos que enxergam o evento, como a tela mostra).
  reacoes_evento: {
    secao: "agenda",
    colunas: { ...tec("ocorrencia_id", "perfil_id"), emoji: E, criado_em: E },
  },
  presencas_evento: {
    secao: "agenda",
    colunas: { ...tec("ocorrencia_id", "perfil_id"), resposta: E, criado_em: E },
  },
  folhas_culto: {
    secao: "agenda",
    colunas: {
      ...tec("ocorrencia_id", "tema", "texto_base", "serie", "versao", "versao_musicas", "alterada_em", "avisada_em"),
      pregador_id: { entra: true, nota: "define em quais cultos a pessoa aparece como quem prega" },
      pregador_nome: nao("nome escrito por quem organiza, só para quem não tem conta no app; sem vínculo com uma conta"),
    },
  },
  momentos_culto: {
    secao: "agenda",
    colunas: {
      ...tec("id", "ocorrencia_id", "ordem", "duracao_min"),
      titulo: { entra: true, nota: "só os momentos em que a pessoa é responsável" },
      responsavel_id: { entra: true, nota: "define de quais momentos a pessoa é responsável" },
      responsavel_nome: nao("nome escrito por quem organiza, só para quem não tem conta no app; sem vínculo com uma conta"),
      observacao: nao(TEXTO_DE_GESTAO),
    },
  },
  eventos: {
    secao: "agenda",
    colunas: {
      ...tec("id", "ministerio_id", "tipo", "local", "link", "descricao", "so_lideranca", "permite_reacoes", "pede_presenca", "repeticao", "repete_ate", "versao", "atualizado_em", "editado_em"),
      titulo: { entra: true, nota: "só o título e a data do evento; o restante é conteúdo da igreja" },
      primeira_data: E,
      criado_em: E,
      criado_por: { entra: true, nota: "define quais eventos aparecem como criados pela pessoa" },
    },
  },

  // ---- Quiz ----
  tentativas_quiz: {
    secao: "quiz",
    colunas: { ...tec("id", "quiz_id", "pessoa_id", "versao"), acertos: E, total: E, criado_em: E },
  },
};

/** Tabelas que NÃO guardam dados de pessoas, cada uma com o motivo. */
export const SEM_DADOS_PESSOAIS: Record<string, string> = {
  biblia_catalogos: "catálogo estrutural das versões da Bíblia (metadados, licença e estrutura); conteúdo público, escrito só por migração; sem texto nem pessoas",
  biblia_versiculos: "texto das versões da Bíblia (NVI/NTLH), importado só por rotina autorizada do mantenedor; conteúdo licenciado, não dado de pessoa; fechada à API",
  ministerios: "cadastro dos ministérios (nome, descrição e participação nos cultos); não identifica pessoas",
  detalhes_culto: "observações para a equipe de um culto; texto de gestão, sem vínculo com pessoa (a tela avisa para não registrar dados sensíveis)",
  modelos_culto: "nomes dos modelos de ordem do culto; não identificam pessoas (032)",
  itens_modelo_culto: "momentos dos modelos de ordem do culto; sem responsáveis (032)",
  musicas: "biblioteca de músicas (título, autor da obra, tom e link); sem vínculo com contas (033)",
  musicas_culto: "músicas de cada culto; não guarda quem escolheu (033)",
  equipes_fora_do_culto: "quais equipes não servem em um culto; não identifica pessoas",
  alternativas_quiz: "alternativas das perguntas dos quizzes; conteúdo da igreja",
  perguntas_quiz: "perguntas dos quizzes; conteúdo da igreja",
  gabaritos_quiz: "respostas corretas dos quizzes; conteúdo da igreja (fechada para todos)",
  blocos_estudo: "blocos de texto e vídeo dos estudos; conteúdo da igreja",
  imagens_estudo: "imagens dos estudos; conteúdo da igreja",
  trilhas: "trilhas de estudo (nome, descrição, escopo); conteúdo da igreja, sem nenhuma pessoa associada (019)",
  passos_trilha: "estudos de cada trilha e sua ordem; conteúdo da igreja, sem pessoas (019)",
  instalacao_contadores: "contadores anônimos do guia de instalação do app (dia, sistema, navegador e tipo de evento); não guardam pessoa, conta, aparelho nem endereço de rede (025)",
  ocorrencias_evento: "datas, horários e local de cada ocorrência dos eventos; conteúdo da igreja, sem nenhuma pessoa associada (024)",
  imagens_quiz: "imagens das perguntas e alternativas dos quizzes; conteúdo da igreja",
  imagens_aviso: "imagens dos avisos; conteúdo da igreja",
  paises_telefone: "tabela de apoio com códigos e formatos de telefone por país",
  regras_ministerio: "regras de montagem das escalas (códigos e parâmetros); não identificam pessoas",
  saidas_ministerio: "contagem anônima de saídas de ministério (só o ministério e a data; nenhuma pessoa associada) para o relatório de pessoas (020)",
};
