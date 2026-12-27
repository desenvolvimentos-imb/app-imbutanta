// Tipos e constantes das notificações (feature 015). ESPELHAM o banco (`tipo_notificacao`, `categoria_notificacao`, `canal_notificacao`, `preferencia_efetiva`); o teste
// `tests/integration/notificacoes-padroes.test.ts` confere que os padrões abaixo são iguais aos do banco. Contrato: specs/015-notificacoes-avisos/data-model.md.

export const CATEGORIAS = ["escalas_trocas", "disponibilidade", "avisos", "estudos", "gestao", "agenda"] as const;
export type Categoria = (typeof CATEGORIAS)[number];

/** Por onde a notificação chega. WhatsApp entra no futuro como mais um canal, sem mudar a tela (RF-041). */
export const CANAIS = ["app", "aparelho"] as const;
export type Canal = (typeof CANAIS)[number];

/** O que a pessoa escolhe por categoria na tela de preferências: nada, só a lista do app (o sino) ou a lista e a notificação no aparelho. Nunca "só aparelho". */
export const ESCOLHAS_DE_NOTIFICACAO = ["nenhuma", "so_app", "app_e_celular"] as const;
export type EscolhaDeNotificacao = (typeof ESCOLHAS_DE_NOTIFICACAO)[number];

export const TIPOS = [
  "escala_incluida",
  "escala_alterada",
  "escala_cancelada",
  "escala_retirada",
  "troca_pedida",
  "troca_resultado",
  "troca_para_aprovar",
  "lembrete_escala_vespera",
  "lembrete_escala_resposta",
  "consulta_aberta",
  "lembrete_consulta_prazo",
  "aviso_novo",
  "estudo_novo",
  "pedido_entrada",
  "conta_nova",
  "evento_novo",
  "evento_alterado",
  "evento_cancelado",
  "lembrete_evento_vespera",
  "culto_cancelado",
  "folha_pronta",
  "folha_mudou",
] as const;
export type TipoNotificacao = (typeof TIPOS)[number];

export const CATEGORIA_DO_TIPO: Record<TipoNotificacao, Categoria> = {
  escala_incluida: "escalas_trocas",
  escala_alterada: "escalas_trocas",
  escala_cancelada: "escalas_trocas",
  escala_retirada: "escalas_trocas",
  troca_pedida: "escalas_trocas",
  troca_resultado: "escalas_trocas",
  troca_para_aprovar: "escalas_trocas",
  lembrete_escala_vespera: "escalas_trocas",
  lembrete_escala_resposta: "escalas_trocas",
  consulta_aberta: "disponibilidade",
  lembrete_consulta_prazo: "disponibilidade",
  aviso_novo: "avisos",
  estudo_novo: "estudos",
  pedido_entrada: "gestao",
  conta_nova: "gestao",
  evento_novo: "agenda",
  evento_alterado: "agenda",
  evento_cancelado: "agenda",
  lembrete_evento_vespera: "agenda",
  culto_cancelado: "escalas_trocas",
  folha_pronta: "escalas_trocas",
  folha_mudou: "escalas_trocas",
};

/** A notificação pede uma ação da pessoa? Se sim, vira "resolvido" quando ela age (RF-006). */
export const PEDE_ACAO: Record<TipoNotificacao, boolean> = {
  escala_incluida: true,
  escala_alterada: true,
  escala_cancelada: false,
  escala_retirada: false,
  troca_pedida: true,
  troca_resultado: false,
  troca_para_aprovar: true,
  lembrete_escala_vespera: false,
  lembrete_escala_resposta: true,
  consulta_aberta: true,
  lembrete_consulta_prazo: true,
  aviso_novo: false,
  estudo_novo: false,
  pedido_entrada: false,
  conta_nova: false,
  evento_novo: false,
  evento_alterado: false,
  evento_cancelado: false,
  lembrete_evento_vespera: false,
  culto_cancelado: false,
  folha_pronta: false,
  folha_mudou: false,
};

export const NOME_DA_CATEGORIA: Record<Categoria, string> = {
  escalas_trocas: "Escalas e trocas",
  disponibilidade: "Disponibilidade",
  avisos: "Avisos",
  estudos: "Estudos",
  gestao: "Gestão",
  agenda: "Agenda",
};

/** Frase curta do que cada categoria traz, mostrada em "Preferências de notificações". */
export const FRASE_DA_CATEGORIA: Record<Categoria, string> = {
  escalas_trocas: "Quando você é escalado(a), uma escala sua muda, alguém pede uma troca ou a folha de um culto em que você serve fica pronta ou muda, e os lembretes das escalas.",
  disponibilidade: "Quando uma consulta de disponibilidade é aberta e o lembrete do prazo.",
  avisos: "Quando um aviso novo é publicado para você.",
  estudos: "Quando um estudo novo é publicado para você.",
  gestao: "Pedidos de entrada nos ministérios que você lidera e, para administradores, contas novas para aprovar.",
  agenda: "Quando um evento da agenda é criado, alterado ou cancelado e o lembrete na véspera dos eventos em que você confirmou presença.",
};

/** Padrões de preferência (RF-024): "No app" ligado em tudo; "No aparelho" ligado em Escalas e trocas, Disponibilidade e Gestão (a Agenda chega só no app, por padrão). */
export const PADRAO_DE_PREFERENCIA: Record<Categoria, Record<Canal, boolean>> = {
  escalas_trocas: { app: true, aparelho: true },
  disponibilidade: { app: true, aparelho: true },
  avisos: { app: true, aparelho: false },
  estudos: { app: true, aparelho: false },
  gestao: { app: true, aparelho: true },
  agenda: { app: true, aparelho: false },
};

/** Fatos mínimos guardados na notificação (nunca nome de pessoa, sexo nem telefone). Espelha o `check` da coluna `dados`. */
export type DadosDoNotificacao = { evento?: string; data?: string; horario?: string; ministerio?: string; titulo?: string };

/** Uma notificação como a lista o recebe do banco. */
export type Notificacao = {
  id: string;
  categoria: Categoria;
  tipo: TipoNotificacao;
  dados: DadosDoNotificacao;
  link: string;
  criado_em: string;
  lido_em: string | null;
  resolvido_em: string | null;
};

export type SituacaoDoNotificacao = "novo" | "lido" | "resolvido";

/** "Resolvido" vence "lido", que vence "novo". Uma notificação nunca volta a não lido. */
export function situacaoDoNotificacao(notificacao: Pick<Notificacao, "lido_em" | "resolvido_em">): SituacaoDoNotificacao {
  if (notificacao.resolvido_em) return "resolvido";
  if (notificacao.lido_em) return "lido";
  return "novo";
}
