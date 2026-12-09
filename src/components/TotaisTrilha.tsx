// Totais de conclusão da trilha para quem a GERENCIA (feature 019, RF-025 a RF-027): "7 de 24 concluíram", sem nomes. Com menos de 5 pessoas com acesso
// não mostra número nenhum (não dá para deduzir quem concluiu) e diz isso. Nunca mostra nomes, datas nem lista; só aparece para trilha publicada.
import { LIMIAR_TOTAIS } from "@/lib/trilhas/limites";
import type { TotaisTrilha as Totais } from "@/lib/trilhas/consultas";

export function TotaisTrilha({ totais }: { totais: Totais }) {
  if ("indisponivel" in totais) {
    return (
      <section aria-labelledby="titulo-totais-trilha" className="flex flex-col gap-2 rounded-lg border-2 border-slate-400 p-4" data-testid="totais-trilha">
        <h2 id="titulo-totais-trilha" className="text-lg font-semibold text-slate-900">
          Quem concluiu esta trilha
        </h2>
        <p className="text-base text-slate-900" data-testid="totais-trilha-texto">
          Os totais aparecem quando a trilha está publicada.
        </p>
      </section>
    );
  }
  return (
    <section aria-labelledby="titulo-totais-trilha" className="flex flex-col gap-2 rounded-lg border-2 border-slate-400 p-4" data-testid="totais-trilha">
      <h2 id="titulo-totais-trilha" className="text-lg font-semibold text-slate-900">
        Quem concluiu esta trilha
      </h2>
      {totais.suficiente ? (
        <p className="text-base text-slate-900" data-testid="totais-trilha-texto">
          <strong>
            {totais.concluiram} de {totais.com_acesso}
          </strong>{" "}
          {totais.com_acesso === 1 ? "pessoa concluiu" : "pessoas concluíram"}
        </p>
      ) : (
        <p className="text-base text-slate-900" data-testid="totais-trilha-texto">
          Poucas pessoas para exibir totais.
        </p>
      )}
      <p className="text-sm text-slate-700">
        São só totais, sem nomes: ninguém vê quem está fazendo ou concluiu uma trilha. Os totais aparecem quando a trilha tem {LIMIAR_TOTAIS} ou mais pessoas com acesso.
      </p>
    </section>
  );
}
