// A lista da Agenda: eventos agrupados por dia ("Hoje", "Amanhã", depois a data), com "Carregar mais" e "Ver eventos anteriores" no fim (024, RF-005).
import Link from "next/link";
import { CLASSES_LINHAS } from "@/components/base/Cartao";
import { CartaoEvento, CLASSES_COLUNA_DO_DIA, DiaDoEvento } from "@/components/CartaoEvento";
import { classesBotao } from "@/components/estilos-botao";
import { enderecoDaAgenda } from "@/lib/agenda/url";
import { DIAS_LISTA } from "@/lib/agenda/limites";
import type { Parametros } from "@/lib/agenda/filtros";
import type { Ocorrencia } from "@/lib/agenda/tipos";

export function ListaDaAgenda({ itens, hoje, parametros }: { itens: Ocorrencia[]; hoje: string; parametros: Parametros }) {
  const grupos = new Map<string, Ocorrencia[]>();
  for (const o of itens) grupos.set(o.data, [...(grupos.get(o.data) ?? []), o]);
  const { anteriores, dias, filtro, mes } = parametros;
  return (
    <div className="flex flex-col gap-4">
      {anteriores && (
        <Link href={enderecoDaAgenda({ filtro, mes })} scroll={false} className={`${classesBotao("secundario")} sm:!w-auto sm:self-start sm:px-6`}>
          Voltar para os próximos eventos
        </Link>
      )}
      {/* Um cartão só: cada dia tem a data numa coluna à esquerda e os eventos dele em linhas ao lado. */}
      <div className={CLASSES_LINHAS}>
        {[...grupos.entries()].map(([data, doDia]) => (
          <section key={data} aria-labelledby={`dia-${data}`} className="flex">
            <h2 id={`dia-${data}`} className={`${CLASSES_COLUNA_DO_DIA} box-content py-3 pl-4`}>
              <DiaDoEvento data={data} hoje={hoje} />
            </h2>
            <ul className="flex min-w-0 flex-1 flex-col divide-y divide-linha-suave">
              {doDia.map((o) => (
                <li key={o.ocorrencia_id}>
                  <CartaoEvento o={o} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {!anteriores && (
        <div className="flex flex-col items-center gap-1">
          <Link
            href={enderecoDaAgenda({ filtro, mes, dias: dias + DIAS_LISTA })}
            scroll={false}
            className={`${classesBotao("secundario")} sm:!w-auto sm:px-8`}
          >
            Carregar mais
          </Link>
          <Link href={enderecoDaAgenda({ filtro, mes, anteriores: true })} scroll={false} className={`${classesBotao("link")} inline-flex items-center`}>
            Ver eventos anteriores
          </Link>
        </div>
      )}
    </div>
  );
}
