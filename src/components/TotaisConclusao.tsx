// Totais de conclusão do estudo para quem GERENCIA (feature 017, RF-018 a RF-020): "9 de 31 concluíram", sem nomes. Com menos de 5 pessoas com acesso
// não mostra número nenhum (não dá para deduzir quem concluiu) e diz isso. Nunca mostra nomes, datas nem lista.
import { LIMIAR_TOTAIS } from "@/lib/progresso/limites";
import type { TotaisConclusao as Totais } from "@/lib/progresso/consultas";

export function TotaisConclusao({ totais }: { totais: Totais }) {
  return (
    <section aria-labelledby="titulo-totais-conclusao" className="flex flex-col gap-2 rounded-lg border-2 border-slate-400 p-4" data-testid="totais-conclusao">
      <h2 id="titulo-totais-conclusao" className="text-lg font-semibold text-slate-900">
        Quem concluiu este estudo
      </h2>
      {totais.suficiente ? (
        <p className="text-base text-slate-900" data-testid="totais-conclusao-texto">
          <strong>
            {totais.concluiram} de {totais.com_acesso}
          </strong>{" "}
          {totais.com_acesso === 1 ? "pessoa concluiu" : "pessoas concluíram"}
        </p>
      ) : (
        <p className="text-base text-slate-900" data-testid="totais-conclusao-texto">
          Poucas pessoas para exibir totais.
        </p>
      )}
      <p className="text-sm text-slate-700">
        São só totais, sem nomes: o progresso de cada pessoa é só dela. Os totais aparecem quando o estudo tem {LIMIAR_TOTAIS} ou mais pessoas com acesso.
      </p>
    </section>
  );
}
