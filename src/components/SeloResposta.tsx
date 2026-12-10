// Situação da resposta de quem está escalado: ícone + texto + cor (nunca só a cor).
import { Etiqueta, type TomEtiqueta } from "@/components/base/Etiqueta";
import type { NomeDoIcone } from "@/components/base/Icone";
import type { RespostaEscala } from "@/lib/escalas/consultas";

const ESTILO: Record<RespostaEscala, { texto: string; icone: NomeDoIcone; tom: TomEtiqueta }> = {
  pendente: { texto: "Pendente", icone: "ajuda", tom: "atencao" },
  confirmado: { texto: "Confirmado", icone: "confirmar", tom: "sucesso" },
  recusado: { texto: "Recusado", icone: "fechar", tom: "erro" },
};

export function SeloResposta({ resposta }: { resposta: RespostaEscala }) {
  const e = ESTILO[resposta];
  return (
    <Etiqueta tom={e.tom} icone={e.icone}>
      {e.texto}
    </Etiqueta>
  );
}
