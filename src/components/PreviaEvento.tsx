// Prévia do evento antes de salvar (024, RF-026): mostra como a pessoa verá o evento, com o que está digitado agora. Nada é gravado.
import { DetalheDoEvento } from "@/components/DetalheDoEvento";
import { classesCartao } from "@/components/base/Cartao";
import type { Repeticao, TipoEvento } from "@/lib/agenda/tipos";

export type DadosDaPrevia = {
  titulo: string;
  tipo: TipoEvento;
  data: string;
  hora_inicio: string | null;
  hora_fim: string | null;
  dia_inteiro: boolean;
  local: string | null;
  link: string | null;
  descricao: string | null;
  ministerio_nome: string | null;
  repeticao: Repeticao;
  so_lideranca: boolean;
};

export function PreviaEvento({ dados }: { dados: DadosDaPrevia }) {
  return (
    <section aria-labelledby="titulo-previa" className={`${classesCartao("padrao")} flex flex-col gap-3`} data-testid="previa-evento">
      <h2 id="titulo-previa" className="font-titulo text-lg font-extrabold text-marca">
        Prévia: assim a pessoa vai ver
      </h2>
      <DetalheDoEvento o={{ ...dados, cancelada: false }} />
    </section>
  );
}
