// Os textos dos relatórios (feature 020): o nome de cada número e COMO foi calculado (RF-023), as mensagens de "nada neste período", de poucas pessoas e de erro.
// Tudo em um lugar para a tela, a planilha e a impressão dizerem exatamente o mesmo.

export type NumeroDoRelatorio = { id: string; nome: string; formula: string };

const n = (id: string, nome: string, formula: string): NumeroDoRelatorio => ({ id, nome, formula });

export const NUMEROS = {
  publicadas: n("publicadas", "Escalas publicadas", "escalas do ministério com data no período e situação publicada"),
  canceladas: n("canceladas", "Escalas canceladas", "escalas do ministério com data no período e situação cancelada"),
  rascunho: n("rascunho", "Escalas em rascunho", "escalas do ministério com data no período que ainda não foram publicadas"),
  vagasTotal: n("vagas_total", "Vagas totais", "todas as vagas das escalas publicadas no período"),
  vagasPreenchidas: n("vagas_preenchidas", "Vagas preenchidas", "vagas com pessoa escolhida nas escalas publicadas no período"),
  vagasSemPessoa: n("vagas_sem_pessoa", "Vagas sem pessoa", "vagas totais − vagas preenchidas"),
  vagasPercentual: n("vagas_percentual", "Percentual preenchido", "vagas preenchidas ÷ vagas totais das escalas publicadas"),
  confirmadas: n("confirmadas", "Respostas confirmadas", "pessoas escaladas (uma vez por escala) que confirmaram, nas escalas publicadas do período"),
  pendentes: n("pendentes", "Respostas pendentes", "pessoas escaladas (uma vez por escala) que ainda não responderam"),
  recusadas: n("recusadas", "Respostas recusadas", "pessoas escaladas (uma vez por escala) que recusaram; sem listar quem"),
  respostasPercentual: n("respostas_percentual", "Percentual de cada resposta", "cada resposta ÷ pessoas escaladas (uma vez por escala) nas escalas publicadas"),
  trocasFeitos: n("trocas_feitos", "Pedidos de troca feitos", "pedidos criados no período em escalas do ministério"),
  trocasResolvidos: n("trocas_resolvidos", "Pedidos resolvidos", "dos pedidos feitos, os aprovados"),
  trocasAbertos: n("trocas_abertos", "Pedidos em aberto", "dos pedidos feitos, os que ainda aguardam resposta e cujo evento não começou"),
  trocasRecusados: n("trocas_recusados", "Pedidos recusados", "dos pedidos feitos, os recusados pela pessoa indicada ou pela liderança"),
  ativos: n("ativos", "Participantes ativos", "participantes do ministério com conta aprovada hoje"),
  pedidosEntrada: n("pedidos_entrada", "Pedidos de entrada pendentes", "pedidos para entrar no ministério que aguardam decisão"),
  entradas: n("entradas", "Novas entradas", "participantes que entraram no ministério dentro do período"),
  saidas: n("saidas", "Saídas", "participações encerradas dentro do período, contadas desde a ativação dos relatórios"),
} as const;

export const TEXTOS = {
  nadaNestePeriodo: "Nada neste período",
  semEscalas: (de: string, ate: string) => `Nada neste período: este ministério não tem escalas entre ${de} e ${ate}.`,
  semTrocas: "Nada neste período: nenhum pedido de troca foi feito.",
  semConsultas: "Nada neste período: nenhuma consulta de disponibilidade foi aberta ou encerrada.",
  semPendencias: "Nenhuma escala dos próximos 14 dias está com vaga sem pessoa ou resposta pendente.",
  semEstudos: "Este ministério não tem estudos, trilhas ou quizzes publicados.",
  poucasPessoas: "poucas pessoas para exibir totais",
  alertaComparacao: "Estes números ajudam a ver onde agir. Eles não comparam o valor dos ministérios.",
  notaSaidas: "As saídas são contadas desde a ativação dos relatórios; antes disso não há registro.",
  finalidadeEquilibrio: "Quantas vezes cada pessoa foi escalada no período, em ordem alfabética, para conferir se a distribuição está justa. É só contagem: não é nota nem classificação.",
  erroConsulta: "Não foi possível carregar o relatório agora. Os números abaixo são os da consulta anterior.",
  erroSemNumeros: "Não foi possível carregar o relatório agora. Tente de novo.",
} as const;

/** "1 vez" / "2 vezes" (equilíbrio das escalas). */
export function textoVezes(vezes: number): string {
  return vezes === 1 ? "1 vez" : `${vezes} vezes`;
}

/** Resumo de um total de estudo, trilha ou quiz para a tela e a planilha. */
export function textoTotalConclusao(total: { suficiente: boolean; concluiram?: number; com_acesso?: number } | { indisponivel: true }): string {
  if ("indisponivel" in total) return "indisponível (trilha fora de uso)";
  if (!total.suficiente) return TEXTOS.poucasPessoas;
  return `${total.concluiram} de ${total.com_acesso} concluíram`;
}

export function textoTotalQuiz(total: { suficiente: boolean; pessoas?: number; media_percentual?: number }): string {
  if (!total.suficiente) return TEXTOS.poucasPessoas;
  return `${total.pessoas} pessoas responderam, pontuação média ${total.media_percentual}%`;
}
