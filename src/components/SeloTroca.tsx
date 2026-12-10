// Situação de um pedido de troca: ícone + texto + cor (nunca só a cor).
import { Etiqueta, type TomEtiqueta } from "@/components/base/Etiqueta";
import type { NomeDoIcone } from "@/components/base/Icone";
import type { SituacaoTroca } from "@/lib/escalas/consultas";

const ESTILO: Record<SituacaoTroca, { texto: string; icone: NomeDoIcone; tom: TomEtiqueta }> = {
  aguardando_indicada: { texto: "Aguardando a pessoa indicada", icone: "relogio", tom: "atencao" },
  aguardando_lider: { texto: "Aguardando o líder", icone: "relogio", tom: "atencao" },
  aprovado: { texto: "Aprovado", icone: "confirmar", tom: "sucesso" },
  recusado_indicada: { texto: "Recusado pela pessoa indicada", icone: "fechar", tom: "erro" },
  recusado_lider: { texto: "Recusado pelo líder", icone: "fechar", tom: "erro" },
  cancelado: { texto: "Cancelado", icone: "fechar", tom: "neutra" },
  sem_efeito: { texto: "Sem efeito", icone: "fechar", tom: "neutra" },
};

export function SeloTroca({ situacao }: { situacao: SituacaoTroca }) {
  const e = ESTILO[situacao];
  return (
    <Etiqueta tom={e.tom} icone={e.icone}>
      {e.texto}
    </Etiqueta>
  );
}
