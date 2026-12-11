// A lista da Agenda: eventos agrupados por dia ("Hoje", "Amanhã", depois a data), com "Carregar mais" e "Anteriores" como links (024, RF-005).
import Link from "next/link";
import { CartaoEvento } from "@/components/CartaoEvento";
import { classesBotao } from "@/components/estilos-botao";
import { enderecoDaAgenda } from "@/lib/agenda/url";
import { DIAS_LISTA } from "@/lib/agenda/limites";
import { rotuloDoDia } from "@/lib/agenda/formatar";
import type { Parametros } from "@/lib/agenda/filtros";
import type { Ocorrencia } from "@/lib/agenda/tipos";

export function ListaDaAgenda({ itens, hoje, parametros }: { itens: Ocorrencia[]; hoje: string; parametros: Parametros }) {
  const grupos = new Map<string, Ocorrencia[]>();
  for (const o of itens) grupos.set(o.data, [...(grupos.get(o.data) ?? []), o]);
  const { anteriores, dias, filtro, mes } = parametros;
  return (
    <div className="flex flex-col gap-5">
      {anteriores ? (
        <Link href={enderecoDaAgenda({ filtro, mes })} scroll={false} className={`${classesBotao("secundario")} sm:!w-auto sm:self-start sm:px-6`}>
          Voltar para os próximos eventos
        </Link>
      ) : (
        <Link href={enderecoDaAgenda({ filtro, mes, anteriores: true })} scroll={false} className={`${classesBotao("link")} self-start`}>
          Anteriores
        </Link>
      )}
      {[...grupos.entries()].map(([data, doDia]) => (
        <section key={data} aria-labelledby={`dia-${data}`} className="flex flex-col gap-2">
          <h2 id={`dia-${data}`} className="font-titulo text-lg font-extrabold capitalize text-tinta">
            {rotuloDoDia(data, hoje)}
          </h2>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {doDia.map((o) => (
              <li key={o.ocorrencia_id}>
                <CartaoEvento o={o} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!anteriores && (
        <Link
          href={enderecoDaAgenda({ filtro, mes, dias: dias + DIAS_LISTA })}
          scroll={false}
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Carregar mais
        </Link>
      )}
    </div>
  );
}
