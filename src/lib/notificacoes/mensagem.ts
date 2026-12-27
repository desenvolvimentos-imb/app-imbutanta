// A frase que a pessoa lê no app, montada a partir de `tipo` + `dados` (feature 015, research D2). Função PURA e testável sem banco.
// Regra: nenhum aviso cita nome de OUTRA pessoa (RF-045); os detalhes e quem fez o quê aparecem na tela de destino, onde o acesso já é controlado.
import { formatarData, formatarDataHora } from "@/lib/escalas/datas";
import type { DadosDoNotificacao, TipoNotificacao } from "./tipos";

/** "Culto de domingo, dom., 14/12 às 19:00 (Louvor)": só junta o que existe. */
function descreverEscala(d: DadosDoNotificacao): string {
  const quando = d.data && d.horario ? formatarDataHora(d.data, d.horario) : d.data ? formatarData(d.data) : "";
  const principal = [d.evento, quando].filter(Boolean).join(", ");
  if (!principal) return d.ministerio ?? "";
  return d.ministerio ? `${principal} (${d.ministerio})` : principal;
}

/** ": detalhe" ou "" quando não há detalhe (evita frase terminando em dois pontos). */
const com = (detalhe: string) => (detalhe ? `: ${detalhe}` : "");

export function mensagemDoNotificacao(tipo: TipoNotificacao, dados: DadosDoNotificacao): string {
  const escala = descreverEscala(dados);
  const titulo = dados.titulo ?? "";
  const emMinisterio = dados.ministerio ? ` (${dados.ministerio})` : "";
  switch (tipo) {
    case "escala_incluida":
      return `Você foi escalado(a)${com(escala)}`;
    case "escala_alterada":
      return `Uma escala sua mudou${com(escala)}`;
    case "escala_cancelada":
      return `Uma escala sua foi cancelada${com(escala)}`;
    case "escala_retirada":
      return `Você saiu de uma escala${com(escala)}`;
    case "troca_pedida":
      return `Você recebeu um pedido de troca${com(escala)}`;
    case "troca_resultado":
      return `Seu pedido de troca teve uma resposta${com(escala)}`;
    case "troca_para_aprovar":
      return `Há um pedido de troca para aprovar${com(escala)}`;
    case "lembrete_escala_vespera":
      return `Lembrete: você tem escala amanhã${com(escala)}`;
    case "lembrete_escala_resposta":
      return `Falta você responder a uma escala${com(escala)}`;
    case "consulta_aberta":
      return `Nova consulta de disponibilidade${com(`${titulo}${emMinisterio}`.trim())}`;
    case "lembrete_consulta_prazo": {
      const prazo = dados.data ? ` (responda até ${formatarData(dados.data)})` : "";
      return `Falta pouco para responder a uma consulta de disponibilidade${com(titulo)}${prazo}`;
    }
    case "aviso_novo":
      return `Novo aviso${com(`${titulo}${emMinisterio}`.trim())}`;
    case "estudo_novo":
      return `Novo estudo${com(`${titulo}${emMinisterio}`.trim())}`;
    case "pedido_entrada":
      return dados.ministerio ? `Há um pedido de entrada no ministério ${dados.ministerio}` : "Há um pedido de entrada em um ministério que você lidera";
    case "conta_nova":
      return "Há uma nova conta para aprovar";
    case "evento_novo":
      return `Novo evento na agenda${com([titulo, dados.data ? formatarData(dados.data) : ""].filter(Boolean).join(", "))}`;
    case "evento_alterado": {
      const agora = dados.data ? `agora ${formatarData(dados.data)}${dados.horario ? ` às ${dados.horario.slice(0, 5)}` : ""}` : "";
      return `Evento alterado${com([titulo, agora].filter(Boolean).join(", "))}`;
    }
    case "evento_cancelado":
      return `Evento cancelado${com([titulo, dados.data ? formatarData(dados.data) : ""].filter(Boolean).join(", "))}`;
    case "culto_cancelado":
      return `Culto cancelado${com(escala)}`;
    case "folha_pronta":
      return `A folha do culto está pronta${com(escala)}`;
    case "folha_mudou":
      return `A folha do culto mudou${com(escala)}`;
    case "lembrete_evento_vespera":
      return `Amanhã${com(`${titulo}${dados.horario ? ` às ${dados.horario.slice(0, 5)}` : ""}`.trim())}`;
  }
}
