import type { CultoDaFolha, EscalaDaFolha, LeituraDaFolha, OrdemDaFolha } from "./tipos";

export type VisaoDaFolha = {
  culto: CultoDaFolha;
  escalas: EscalaDaFolha[];
  ordem: OrdemDaFolha | null;
  duracaoPrevista: number | null;
  administrador: boolean;
};

// As três formas de leitura recebem só os campos de exibição, mesmo quando a RPC entrega dados de edição.
export function montarFolha(leitura: LeituraDaFolha): VisaoDaFolha {
  const { ocorrencia_id, titulo, data, hora_inicio, hora_fim, dia_inteiro, local, cancelada, ministerio_nome } = leitura.culto;
  const escalas = leitura.escalas.map((escala) => ({
    id: escala.id,
    ministerio_id: escala.ministerio_id,
    ministerio: escala.ministerio,
    evento: escala.evento,
    data: escala.data,
    horario: escala.horario,
    divergente: escala.divergente,
    vagas: escala.vagas.map(({ funcao, rotulo, pessoa, em_aberto, minha }) => ({
      funcao, rotulo, pessoa: pessoa && { nome: pessoa.nome }, em_aberto, minha,
    })),
  }));
  const ordem = leitura.ordem && {
    situacao: leitura.ordem.situacao,
    momentos: leitura.ordem.momentos.map(({ posicao, titulo, duracao_minutos, observacao, responsavel, meu }) => ({
      posicao, titulo, duracao_minutos, observacao, meu,
      responsavel: responsavel && { tipo: responsavel.tipo, nome: responsavel.nome },
    })),
  };
  const momentos = ordem?.momentos ?? [];
  const duracaoPrevista = momentos.length > 0 && momentos.every((m) => m.duracao_minutos !== null)
    ? momentos.reduce((total, m) => total + (m.duracao_minutos ?? 0), 0)
    : null;

  return {
    culto: { ocorrencia_id, titulo, data, hora_inicio, hora_fim, dia_inteiro, local, cancelada, ministerio_nome },
    escalas,
    ordem,
    duracaoPrevista,
    administrador: leitura.papel === "administrador",
  };
}
