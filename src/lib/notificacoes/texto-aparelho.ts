// Texto na tela do aparelho (feature 015, RF-036). GENÉRICO e curto: a tela de bloqueio pode ser vista por outras pessoas.
// A função recebe SÓ o tipo: por construção, título de aviso ou estudo, nome de pessoa e nome de ministério não conseguem chegar aqui.
import type { TipoNotificacao } from "./tipos";

const TEXTOS: Record<TipoNotificacao | "teste", string> = {
  escala_incluida: "Você foi escalado(a) para uma nova escala",
  escala_alterada: "Uma escala sua mudou",
  escala_cancelada: "Uma escala sua foi cancelada",
  escala_retirada: "Você saiu de uma escala",
  troca_pedida: "Você recebeu um pedido de troca",
  troca_resultado: "Seu pedido de troca teve uma resposta",
  troca_para_aprovar: "Há um pedido de troca para aprovar",
  lembrete_escala_vespera: "Lembrete: você tem escala amanhã",
  lembrete_escala_resposta: "Falta você responder a uma escala",
  consulta_aberta: "Nova consulta de disponibilidade",
  lembrete_consulta_prazo: "Falta pouco para responder a uma consulta",
  aviso_novo: "Novo aviso",
  estudo_novo: "Novo estudo",
  pedido_entrada: "Há um pedido de entrada em um ministério",
  conta_nova: "Há uma nova conta para aprovar",
  evento_novo: "Há novidade na agenda da igreja",
  evento_alterado: "Há novidade na agenda da igreja",
  evento_cancelado: "Há novidade na agenda da igreja",
  lembrete_evento_vespera: "Lembrete: você tem um evento amanhã",
  culto_cancelado: "Um culto em que você serve foi cancelado",
  folha_pronta: "A folha de um culto em que você serve está pronta",
  folha_mudou: "A folha de um culto em que você serve mudou",
  teste: "Aviso de teste: está tudo certo",
};

export function textoDoAparelho(tipo: TipoNotificacao | "teste"): string {
  return TEXTOS[tipo];
}
