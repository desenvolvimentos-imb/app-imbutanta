// Um passo do guia (feature 025, RF-013): número, texto grande e, quando há, o NOME exato do botão com o desenho do ícone ao lado.
import { IconeDeInstalacao } from "@/components/IconesDeInstalacao";
import { NOME_ICONE, type Passo } from "@/lib/instalacao/guias";

export function PassoDeInstalacao({ passo, numero }: { passo: Passo; numero: number }) {
  return (
    <li className="flex items-start gap-3">
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-marca text-base font-extrabold text-na-marca">
        {numero}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-cartao border border-borda bg-superficie p-4">
      <p className="text-[18px] leading-snug text-tinta">{passo.texto}</p>
      {passo.botao && (
        <p className="flex items-center gap-2.5 rounded-controle bg-marca-clara px-3 py-2 text-base font-bold text-marca">
          {passo.icone && <IconeDeInstalacao id={passo.icone} />}
          <span>
            <span className="sr-only">Procure o botão: </span>
            {passo.botao}
            {passo.icone && <span className="block text-[13px] font-normal text-tinta-suave">Desenho: {NOME_ICONE[passo.icone]}</span>}
          </span>
        </p>
      )}
      </div>
    </li>
  );
}
