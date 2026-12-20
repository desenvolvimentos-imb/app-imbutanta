// Vagas de uma escala em modo de leitura: função, rótulo e quem ocupa (ou "Em aberto").
// O gestor recebe também a resposta, o motivo da recusa e o destaque (FR-022, FR-023).
import { TextoCampo } from "@/components/biblia/TextoCampo";
import { classesCartao } from "@/components/base/Cartao";
import { DestaqueVaga } from "@/components/DestaqueVaga";
import { SeloDisponibilidade } from "@/components/SeloDisponibilidade";
import { SeloExcecaoDoLider } from "@/components/SeloExcecaoDoLider";
import type { SituacaoNaData } from "@/lib/disponibilidade/consultas";
import type { VagaDaEscala } from "@/lib/escalas/consultas";

const ROTULO_RESPOSTA = { pendente: "Pendente", confirmado: "Confirmado", recusado: "Recusado" } as const;

export function ListaVagas({ vagas, disponibilidade = {}, excecoesDoLider = [] }: {
  vagas: VagaDaEscala[]; disponibilidade?: Record<string, SituacaoNaData>;
  /** Pessoas (nesta escala) cuja ultrapassagem de limite o líder aceitou; só o gestor recebe. */
  excecoesDoLider?: string[];
}) {
  if (vagas.length === 0) {
    return <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Esta escala ainda não tem vagas.</p>;
  }
  return (
    <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {vagas.map((v) => (
        <li key={v.id} className={`${classesCartao("padrao")} flex flex-col gap-2`}>
          <div className="flex items-start justify-between gap-2">
            <p className="text-[17px] font-extrabold">
              {v.funcao}
              {v.rotulo && <span className="font-normal text-tinta-suave"> · {v.rotulo}</span>}
            </p>
            <DestaqueVaga tipo={v.precisa_atencao} />
          </div>
          <p className="text-base">
            {v.pessoa ? (
              <>
                {v.pessoa.nome}
                {v.minha && <span className="font-medium"> (você)</span>}
                {excecoesDoLider.includes(v.pessoa.id) && <SeloExcecaoDoLider />}
              </>
            ) : (
              <span className="font-medium">Em aberto</span>
            )}
          </p>
          {v.pessoa && disponibilidade[v.pessoa.id] && disponibilidade[v.pessoa.id] !== "disponivel" && (
            <p className="flex flex-wrap items-center gap-2 text-base">
              Disponibilidade nesta data: <SeloDisponibilidade situacao={disponibilidade[v.pessoa.id]} />
            </p>
          )}
          {v.resposta && (
            <p className="text-base text-tinta-suave">
              Resposta: {ROTULO_RESPOSTA[v.resposta]}
              {v.resposta === "recusado" && v.motivo ? (
                <>
                  {" — "}
                  <TextoCampo texto={v.motivo} />
                </>
              ) : null}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
