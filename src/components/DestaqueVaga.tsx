// Selo de destaque de uma vaga para o líder: recusada, sem resposta ou em aberto (FR-023, FR-028).
// Etiqueta com ícone + texto + cor (nunca só a cor), por acessibilidade.
import { Etiqueta, type TomEtiqueta } from "@/components/base/Etiqueta";
import type { NomeDoIcone } from "@/components/base/Icone";

type Tipo = "recusada" | "sem_resposta" | "em_aberto";

const ESTILO: Record<Tipo, { texto: string; icone: NomeDoIcone; tom: TomEtiqueta }> = {
  recusada: { texto: "Recusou", icone: "fechar", tom: "erro" },
  sem_resposta: { texto: "Sem resposta", icone: "ajuda", tom: "atencao" },
  em_aberto: { texto: "Em aberto", icone: "alerta", tom: "atencao" },
};

export function DestaqueVaga({ tipo }: { tipo: Tipo | null | undefined }) {
  if (!tipo) return null;
  const e = ESTILO[tipo];
  return (
    <Etiqueta tom={e.tom} icone={e.icone}>
      {e.texto}
    </Etiqueta>
  );
}
