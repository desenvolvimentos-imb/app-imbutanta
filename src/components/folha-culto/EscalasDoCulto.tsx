import { classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { AvisoDeDivergencia } from "./AvisoDeDivergencia";
import { formatarDataHora } from "@/lib/escalas/datas";
import { textoDaDivergencia } from "@/lib/folha-culto/divergencia";
import type { VisaoDaFolha } from "@/lib/folha-culto/visao";

export function EscalasDoCulto({ culto, escalas, administrador }: Pick<VisaoDaFolha, "culto" | "escalas" | "administrador">) {
  return (
    <section aria-labelledby="titulo-escalas-culto" className="flex min-w-0 flex-col gap-3">
      <h2 id="titulo-escalas-culto" className="text-xl">Escalas do culto</h2>
      {escalas.length === 0 ? (
        <EstadoVazio
          icone="calendario"
          titulo="Nenhuma escala publicada está ligada a este culto"
          texto={administrador ? "Para incluir uma escala, ligue-a ao culto e publique-a no ministério." : undefined}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {escalas.map((escala) => (
            <li key={escala.id} className={`${classesCartao("padrao")} flex min-w-0 flex-col gap-2 break-words`}>
              <h3 className="text-base">{escala.ministerio}</h3>
              <p className="text-sm text-tinta">{escala.evento} · {formatarDataHora(escala.data, escala.horario)}</p>
              <AvisoDeDivergencia
                divergente={escala.divergente}
                texto={escala.divergente ? textoDaDivergencia(escala, culto) : undefined}
              />
              <ul className="flex flex-col gap-1 text-sm">
                {escala.vagas.map((vaga, indice) => (
                  <li key={indice} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span><strong>{vaga.funcao}{vaga.rotulo && ` · ${vaga.rotulo}`}</strong> · {vaga.pessoa?.nome ?? "Vaga em aberto"}</span>
                    {vaga.minha && <Etiqueta>Você</Etiqueta>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
