// Cartão "Próximos eventos" da tela inicial (024, RF-004): até 3 eventos dos próximos 14 dias que a pessoa pode ver, e o link "Ver agenda".
import Link from "next/link";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { CartaoEvento } from "@/components/CartaoEvento";
import { DIAS_CARTAO_INICIO } from "@/lib/agenda/limites";
import { rotuloDoDia } from "@/lib/agenda/formatar";
import type { Ocorrencia } from "@/lib/agenda/tipos";

export function CartaoProximosEventos({ itens, hoje }: { itens: Ocorrencia[]; hoje: string }) {
  return (
    <section aria-labelledby="titulo-proximos-eventos" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="titulo-proximos-eventos" className="font-titulo text-xl font-extrabold text-tinta">
          Próximos eventos
        </h2>
        <Link href="/agenda" className={`${classesBotao("link")} inline-flex items-center gap-1 no-underline`}>
          Ver agenda
          <Icone nome="seta" tamanho={20} />
        </Link>
      </div>
      {itens.length === 0 ? (
        <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Nenhum evento nos próximos {DIAS_CARTAO_INICIO} dias.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {itens.map((o) => (
            <li key={o.ocorrencia_id} className="flex flex-col gap-1">
              <span className="text-[13px] font-bold capitalize text-tinta-suave">{rotuloDoDia(o.data, hoje)}</span>
              <CartaoEvento o={o} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
