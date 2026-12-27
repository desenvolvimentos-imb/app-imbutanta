// FONTE ÚNICA da navegação do app (funcionalidade 012): destinos, abas, ações de cada área, itens do menu da pessoa
// e mapa de rotas (área, rótulo e tela-pai). Barra inferior, coluna lateral, cabeçalho, abas, trilha, menu e painel de
// atenção leem DAQUI; nenhuma tela guarda lista própria. Ver specs/012-navegacao-layout-computador/contracts/navegacao.md.
//
// Atenção: esconder uma opção NÃO é segurança. Quem pode ver ou alterar cada coisa é decidido pelo banco (RLS e funções);
// o que está aqui só escolhe o que mostrar.

export type Papel = "membro" | "administrador";

/** O que a navegação precisa saber da pessoa (vem do perfil lido na sessão). */
export type Contexto = { papel: Papel; lidera: boolean };

/** Quem decide pedidos de entrada: administrador ou quem lidera ao menos um ministério ativo. */
export const decide = (c: Contexto): boolean => c.papel === "administrador" || c.lidera;
/** Quem administra: só o administrador. */
export const administra = (c: Contexto): boolean => c.papel === "administrador";

export type AreaId = "inicio" | "escalas" | "igreja" | "estudos" | "ministerios";

/** Contagens do que espera ação da pessoa. Derivadas de dados que já existem; nada é guardado. */
export type Pendencias = {
  escalasSemResposta: number;
  trocas: number;
  consultasAguardando: number;
  /** Só quem decide recebe valor maior que zero (o banco já filtra). */
  pedidosEntrada: number;
  /** Só o administrador recebe valor maior que zero. */
  contasNovas: number;
  /** Notificações que a pessoa ainda não leu e que não foram resolvidas (o número do sino; feature 015). */
  notificacoesNaoLidos: number;
};

export type ChavePendencia = "escalasSemResposta" | "trocas" | "consultasAguardando";

export type Destino = { id: AreaId; rotulo: string; href: string };

/** Os cinco destinos de uso diário: iguais para qualquer papel, sempre nesta ordem. */
export const DESTINOS: readonly Destino[] = [
  { id: "inicio", rotulo: "Início", href: "/inicio" },
  { id: "escalas", rotulo: "Escalas", href: "/minhas-escalas" },
  // 024: o destino que era "Avisos" passou a se chamar "Igreja" e tem as abas Agenda (primeira) e Avisos. Os endereços dos avisos não mudaram.
  { id: "igreja", rotulo: "Igreja", href: "/agenda" },
  { id: "estudos", rotulo: "Estudos", href: "/estudos" },
  { id: "ministerios", rotulo: "Ministérios", href: "/meus-ministerios" },
];

/**
 * `rotuloCurto` é o texto que cabe na tela quando o nome inteiro não cabe no controle segmentado do celular ("Minhas" para
 * "Minhas escalas"). O NOME ACESSÍVEL é sempre o `rotulo` completo (ver `nomeAcessivelDaAba` em rotas.ts).
 */
export type Aba = { rotulo: string; rotuloCurto?: string; href: string; pendencia?: ChavePendencia };
export type AreaComAbas = Exclude<AreaId, "inicio">;

/**
 * Abas de cada área. Só aparecem nas telas que são, elas mesmas, uma aba.
 * Regra de agrupamento (021): NO MÁXIMO 3 abas por área, porque o controle segmentado as divide em partes iguais, sem rolagem
 * lateral. O que é raro ("Arquivados") vira link no fim da lista, não aba. Área com uma aba só (Avisos) não mostra controle.
 */
export const ABAS: Record<AreaComAbas, readonly Aba[]> = {
  escalas: [
    { rotulo: "Minhas escalas", rotuloCurto: "Minhas", href: "/minhas-escalas", pendencia: "escalasSemResposta" },
    { rotulo: "Pedidos de troca", rotuloCurto: "Trocas", href: "/pedidos-de-troca", pendencia: "trocas" },
    { rotulo: "Disponibilidade", href: "/disponibilidade", pendencia: "consultasAguardando" },
  ],
  ministerios: [
    { rotulo: "Meus ministérios", rotuloCurto: "Meus", href: "/meus-ministerios" },
    { rotulo: "Todos os ministérios", rotuloCurto: "Todos", href: "/ministerios" },
  ],
  igreja: [
    { rotulo: "Agenda", href: "/agenda" },
    { rotulo: "Avisos", href: "/avisos" },
  ],
  estudos: [
    { rotulo: "Estudos", href: "/estudos" },
    { rotulo: "Trilhas", href: "/estudos/trilhas" },
    { rotulo: "Meu progresso", href: "/estudos/meu-progresso" },
  ],
};

/**
 * Abas DENTRO de um ministério (027): Escalas (a raiz), Equipe e Ajustes. Também no máximo 3. "Ajustes" só aparece para quem gere
 * (a tela decide com `abasVisiveis`). Os endereços dependem do id do ministério.
 */
export const ABAS_DO_MINISTERIO = [
  { id: "escalas", rotulo: "Escalas", sufixo: "" },
  { id: "equipe", rotulo: "Equipe", sufixo: "/equipe" },
  { id: "ajustes", rotulo: "Ajustes", sufixo: "/ajustes" },
] as const;

export const enderecoDaAba = (ministerioId: string, sufixo: string) => `/ministerios/${ministerioId}${sufixo}`;

/**
 * `celular`: onde a ação aparece abaixo de 1024 px. Sem valor, numa linha abaixo das abas; "fim", como link no fim da lista
 * (`RodapeDaArea`); "nao", não aparece (criar algo fica dentro de "Gerenciar"). No computador todas ficam na linha do título.
 */
export type AcaoDaArea = {
  rotulo: string;
  href: string;
  quem: "decide" | "administra";
  celular?: "fim" | "nao";
  /** Em que abas a ação aparece (endereços das abas). Sem o campo, aparece em todas as abas da área (024: Igreja tem duas abas com ações diferentes). */
  abas?: readonly string[];
};

/** Ações de criar e gerenciar DENTRO da própria área (RF-014). */
export const ACOES_DA_AREA: Partial<Record<AreaComAbas, readonly AcaoDaArea[]>> = {
  igreja: [
    { rotulo: "Novo evento", href: "/agenda/gerenciar/novo", quem: "decide", celular: "nao", abas: ["/agenda"] },
    { rotulo: "Gerenciar agenda", href: "/agenda/gerenciar", quem: "decide", celular: "fim", abas: ["/agenda"] },
    { rotulo: "Novo aviso", href: "/avisos/gerenciar/novo", quem: "decide", celular: "nao", abas: ["/avisos"] },
    { rotulo: "Gerenciar", href: "/avisos/gerenciar", quem: "decide", celular: "fim", abas: ["/avisos"] },
  ],
  estudos: [
    { rotulo: "Novo estudo", href: "/estudos/gerenciar/novo", quem: "decide", celular: "nao" },
    { rotulo: "Gerenciar", href: "/estudos/gerenciar", quem: "decide", celular: "fim" },
  ],
  ministerios: [{ rotulo: "Novo ministério", href: "/ministerios/novo", quem: "administra" }],
};

export type ItemDoMenu =
  | { tipo: "link"; id: string; rotulo: string; href: string; quem: "todos" | "decide" | "administra" }
  | { tipo: "sair"; id: "sair"; rotulo: string; quem: "todos" };

/** Itens do menu da pessoa, na ordem em que aparecem. */
export const ITENS_DO_MENU: readonly ItemDoMenu[] = [
  { tipo: "link", id: "conta", rotulo: "Conta", href: "/conta", quem: "todos" },
  { tipo: "link", id: "aprovacoes", rotulo: "Pedidos e aprovações", href: "/aprovacoes", quem: "decide" },
  // Relatórios para a liderança (020): quem decide (administrador ou líder). Participante comum nem vê o item; a página responde "não existe" a quem digita o endereço.
  { tipo: "link", id: "relatorios", rotulo: "Relatórios", href: "/relatorios", quem: "decide" },
  // Histórico de atividades (029): quem decide (administrador ou líder). Participante comum nem vê o item; a página responde "não existe" a quem digita o endereço.
  { tipo: "link", id: "historico", rotulo: "Histórico de atividades", href: "/historico", quem: "decide" },
  { tipo: "link", id: "usuarios", rotulo: "Usuários", href: "/usuarios", quem: "administra" },
  // Guia de instalação (025): sempre disponível, em qualquer aparelho; no computador a tela só explica.
  { tipo: "link", id: "instalar", rotulo: "Instalar o app", href: "/instalar", quem: "todos" },
  { tipo: "link", id: "privacidade", rotulo: "Termos e privacidade", href: "/privacidade", quem: "todos" },
  { tipo: "sair", id: "sair", rotulo: "Sair", quem: "todos" },
];

export type RotaDoMapa = {
  /** Padrão do endereço, com `[nome]` nos trechos que variam. */
  padrao: string;
  rotulo: string;
  /** Área cujo destino fica marcado na navegação; `null` para telas sem destino (conta, aprovações, usuários). */
  area: AreaId | null;
  /** Tela do nível acima (voltar e trilha); `null` só no início. */
  pai: string | null;
};

const MIN = "/ministerios/[id]";
const LOUVOR = `${MIN}/louvor`;
const REGRAS = `${LOUVOR}/regras`;

/** Toda página de `src/app/(app)/` tem uma linha aqui (um teste compara com as pastas). */
export const ROTAS: readonly RotaDoMapa[] = [
  { padrao: "/inicio", rotulo: "Início", area: "inicio", pai: null },

  { padrao: "/minhas-escalas", rotulo: "Minhas escalas", area: "escalas", pai: "/inicio" },
  { padrao: "/pedidos-de-troca", rotulo: "Pedidos de troca", area: "escalas", pai: "/inicio" },
  { padrao: "/disponibilidade", rotulo: "Disponibilidade", area: "escalas", pai: "/inicio" },
  { padrao: "/disponibilidade/[consultaId]", rotulo: "Consulta", area: "escalas", pai: "/disponibilidade" },

  { padrao: "/meus-ministerios", rotulo: "Meus ministérios", area: "ministerios", pai: "/inicio" },
  { padrao: "/ministerios", rotulo: "Todos os ministérios", area: "ministerios", pai: "/inicio" },
  { padrao: "/ministerios/novo", rotulo: "Novo ministério", area: "ministerios", pai: "/ministerios" },
  { padrao: MIN, rotulo: "Ministério", area: "ministerios", pai: "/ministerios" },
  { padrao: `${MIN}/escalas/nova`, rotulo: "Nova escala", area: "escalas", pai: MIN },
  { padrao: `${MIN}/escalas/[escalaId]`, rotulo: "Escala", area: "escalas", pai: MIN },
  { padrao: `${MIN}/equipe`, rotulo: "Equipe", area: "ministerios", pai: "/ministerios" },
  { padrao: `${MIN}/ajustes`, rotulo: "Ajustes", area: "ministerios", pai: "/ministerios" },
  { padrao: `${MIN}/disponibilidade`, rotulo: "Consultas de disponibilidade", area: "escalas", pai: MIN },
  { padrao: `${MIN}/disponibilidade/nova`, rotulo: "Nova consulta", area: "escalas", pai: `${MIN}/disponibilidade` },
  { padrao: `${MIN}/disponibilidade/[consultaId]`, rotulo: "Consulta", area: "escalas", pai: `${MIN}/disponibilidade` },

  { padrao: `${LOUVOR}/gerar`, rotulo: "Gerar a partir da disponibilidade", area: "ministerios", pai: MIN },
  { padrao: `${MIN}/resultado`, rotulo: "Resultado do mês", area: "ministerios", pai: MIN },
  { padrao: REGRAS, rotulo: "Regras de geração", area: "ministerios", pai: `${MIN}/ajustes` },
  { padrao: `${REGRAS}/nova`, rotulo: "Nova regra", area: "ministerios", pai: REGRAS },
  { padrao: `${REGRAS}/editar/[codigo]`, rotulo: "Editar regra", area: "ministerios", pai: REGRAS },
  { padrao: `${REGRAS}/historico`, rotulo: "Histórico", area: "ministerios", pai: REGRAS },
  { padrao: `${REGRAS}/historico/[numero]`, rotulo: "Versão", area: "ministerios", pai: `${REGRAS}/historico` },
  { padrao: `${REGRAS}/importar`, rotulo: "Importar regras", area: "ministerios", pai: REGRAS },
  { padrao: `${REGRAS}/exportar`, rotulo: "Exportar regras", area: "ministerios", pai: REGRAS },
  { padrao: `${REGRAS}/publicar`, rotulo: "Publicar regras", area: "ministerios", pai: REGRAS },
  { padrao: `${REGRAS}/testar`, rotulo: "Testar regras", area: "ministerios", pai: REGRAS },

  // Feature 024: a Agenda é a primeira aba do destino "Igreja"; detalhe e gestão ficam abaixo dela.
  { padrao: "/agenda", rotulo: "Agenda", area: "igreja", pai: "/inicio" },
  { padrao: "/agenda/[ocorrenciaId]", rotulo: "Evento", area: "igreja", pai: "/agenda" },
  // Feature 031: o culto e a sua organização ficam abaixo da Agenda.
  { padrao: "/cultos", rotulo: "Organizar cultos", area: "igreja", pai: "/agenda" },
  { padrao: "/cultos/configuracao", rotulo: "Configuração dos cultos", area: "igreja", pai: "/cultos" },
  { padrao: "/cultos/[ocorrenciaId]", rotulo: "Culto", area: "igreja", pai: "/agenda" },
  // Folha do culto (032 a 034). A versão para imprimir vive em `(impressao)`, fora do casco.
  { padrao: "/cultos/[ocorrenciaId]/montar", rotulo: "Ordem e pregação", area: "igreja", pai: "/cultos/[ocorrenciaId]" },
  { padrao: "/cultos/[ocorrenciaId]/musicas", rotulo: "Músicas do culto", area: "igreja", pai: "/cultos/[ocorrenciaId]" },
  { padrao: "/cultos/modelos", rotulo: "Modelos de culto", area: "igreja", pai: "/cultos" },
  { padrao: "/cultos/modelos/[modeloId]", rotulo: "Modelo", area: "igreja", pai: "/cultos/modelos" },
  { padrao: "/musicas", rotulo: "Músicas", area: "igreja", pai: "/agenda" },
  { padrao: "/musicas/nova", rotulo: "Nova música", area: "igreja", pai: "/musicas" },
  { padrao: "/musicas/[id]", rotulo: "Música", area: "igreja", pai: "/musicas" },
  { padrao: "/agenda/gerenciar", rotulo: "Gerenciar agenda", area: "igreja", pai: "/agenda" },
  { padrao: "/agenda/gerenciar/novo", rotulo: "Novo evento", area: "igreja", pai: "/agenda/gerenciar" },
  { padrao: "/agenda/gerenciar/[eventoId]", rotulo: "Editar evento", area: "igreja", pai: "/agenda/gerenciar" },

  { padrao: "/avisos", rotulo: "Avisos", area: "igreja", pai: "/inicio" },
  // 021: o endereço é o mesmo de sempre, mas deixou de ser aba: é tela interna (Voltar leva à lista), alcançada pelo link "Ver avisos arquivados".
  { padrao: "/avisos/arquivados", rotulo: "Arquivados", area: "igreja", pai: "/avisos" },
  { padrao: "/avisos/[id]", rotulo: "Aviso", area: "igreja", pai: "/avisos" },
  { padrao: "/avisos/gerenciar", rotulo: "Gerenciar avisos", area: "igreja", pai: "/avisos" },
  { padrao: "/avisos/gerenciar/novo", rotulo: "Novo aviso", area: "igreja", pai: "/avisos/gerenciar" },
  { padrao: "/avisos/gerenciar/[id]", rotulo: "Editar aviso", area: "igreja", pai: "/avisos/gerenciar" },
  { padrao: "/avisos/gerenciar/[id]/visualizar", rotulo: "Prévia", area: "igreja", pai: "/avisos/gerenciar/[id]" },

  { padrao: "/estudos", rotulo: "Estudos", area: "estudos", pai: "/inicio" },
  { padrao: "/estudos/arquivados", rotulo: "Arquivados", area: "estudos", pai: "/estudos" },
  // Feature 017: o progresso pessoal. É uma aba da área Estudos; a confirmação de "Limpar meu progresso" fica abaixo dela.
  { padrao: "/estudos/meu-progresso", rotulo: "Meu progresso", area: "estudos", pai: "/inicio" },
  { padrao: "/estudos/meu-progresso/limpar", rotulo: "Limpar meu progresso", area: "estudos", pai: "/estudos/meu-progresso" },
  // Feature 019: trilhas de estudo. A lista é uma aba da área Estudos; a gestão é irmã de "Gerenciar estudos" (028: as duas se alternam pelo seletor Estudos | Trilhas).
  { padrao: "/estudos/trilhas", rotulo: "Trilhas", area: "estudos", pai: "/inicio" },
  { padrao: "/estudos/trilhas/[id]", rotulo: "Trilha", area: "estudos", pai: "/estudos/trilhas" },
  { padrao: "/estudos/trilhas/gerenciar", rotulo: "Gerenciar trilhas", area: "estudos", pai: "/estudos" },
  { padrao: "/estudos/trilhas/gerenciar/novo", rotulo: "Nova trilha", area: "estudos", pai: "/estudos/trilhas/gerenciar" },
  { padrao: "/estudos/trilhas/gerenciar/[id]", rotulo: "Editar trilha", area: "estudos", pai: "/estudos/trilhas/gerenciar" },
  { padrao: "/estudos/trilhas/gerenciar/[id]/previa", rotulo: "Prévia da trilha", area: "estudos", pai: "/estudos/trilhas/gerenciar/[id]" },
  { padrao: "/estudos/[id]", rotulo: "Estudo", area: "estudos", pai: "/estudos" },
  { padrao: "/estudos/[id]/quiz", rotulo: "Quiz", area: "estudos", pai: "/estudos/[id]" },
  { padrao: "/estudos/gerenciar", rotulo: "Gerenciar estudos", area: "estudos", pai: "/estudos" },
  { padrao: "/estudos/gerenciar/novo", rotulo: "Novo estudo", area: "estudos", pai: "/estudos/gerenciar" },
  { padrao: "/estudos/gerenciar/[id]", rotulo: "Editar estudo", area: "estudos", pai: "/estudos/gerenciar" },
  { padrao: "/estudos/gerenciar/[id]/visualizar", rotulo: "Prévia", area: "estudos", pai: "/estudos/gerenciar/[id]" },
  { padrao: "/estudos/gerenciar/[id]/quiz", rotulo: "Quiz do estudo", area: "estudos", pai: "/estudos/gerenciar/[id]" },
  { padrao: "/estudos/gerenciar/[id]/quiz/previa", rotulo: "Prévia do quiz", area: "estudos", pai: "/estudos/gerenciar/[id]/quiz" },

  { padrao: "/aprovacoes", rotulo: "Pedidos e aprovações", area: null, pai: "/inicio" },
  { padrao: "/usuarios", rotulo: "Usuários", area: null, pai: "/inicio" },
  { padrao: "/relatorios", rotulo: "Relatórios", area: null, pai: "/inicio" },
  { padrao: "/historico", rotulo: "Histórico de atividades", area: null, pai: "/inicio" },
  { padrao: "/historico/[id]", rotulo: "Detalhe da atividade", area: null, pai: "/historico" },
  { padrao: "/conta", rotulo: "Conta", area: null, pai: "/inicio" },
  { padrao: "/notificacoes", rotulo: "Notificações", area: null, pai: "/inicio" },
  { padrao: "/notificacoes/[id]", rotulo: "Notificação", area: null, pai: "/notificacoes" },
  { padrao: "/instalar", rotulo: "Instalar o app", area: null, pai: "/inicio" },
  { padrao: "/conta/notificacoes", rotulo: "Preferências de notificações", area: null, pai: "/conta" },
  // Feature 014: "Meus dados" vive no grupo `(titular)` (aceita qualquer situação de conta); o casco do app só aparece para conta aprovada.
  { padrao: "/meus-dados", rotulo: "Meus dados", area: null, pai: "/conta" },
  { padrao: "/meus-dados/confirmar", rotulo: "Confirmar identidade", area: null, pai: "/meus-dados" },
  // Feature 030: a Bíblia também vive no grupo `(titular)` (qualquer situação de conta). Não é um sexto destino principal.
  { padrao: "/biblia", rotulo: "Bíblia", area: null, pai: "/inicio" },
];
