// Visão da grade por data: um cartão por data, com os totais, a contagem por função e as pessoas
// em três grupos. É a visão padrão no celular (sem rolagem horizontal da página).
import { classesCartao } from "@/components/base/Cartao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { ContagemPorFuncao } from "@/components/ContagemPorFuncao";
import { SeloDisponibilidade } from "@/components/SeloDisponibilidade";
import type { GradeConsulta, SituacaoNaData } from "@/lib/disponibilidade/consultas";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";

const GRUPOS: { situacao: SituacaoNaData; titulo: string }[] = [
  { situacao: "disponivel", titulo: "Disponíveis" },
  { situacao: "indisponivel", titulo: "Indisponíveis" },
  { situacao: "sem_resposta", titulo: "Sem resposta" },
];

export function VisaoPorData({ grade, podeCorrigir = false }: { grade: GradeConsulta; podeCorrigir?: boolean }) {
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {grade.datas.map((d) => (
        <li key={d.id} className={`${classesCartao("padrao")} flex flex-col gap-3`}>
          <div>
            <p className="text-[17px] font-extrabold">
              {formatarDataConsulta(d.data)}
              {d.rotulo && <span className="font-normal text-tinta-suave"> · {d.rotulo}</span>}
            </p>
            <p className="text-base">
              {d.disponiveis} {d.disponiveis === 1 ? "disponível" : "disponíveis"}
              {d.passada && <span className="text-tinta-suave"> · já passou</span>}
            </p>
          </div>
          <ContagemPorFuncao itens={d.por_funcao} />
          {GRUPOS.map((g) => {
            const pessoas = grade.participantes.filter((p) => (p.respostas[d.id]?.resposta ?? "sem_resposta") === g.situacao);
            return (
              <div key={g.situacao} className="flex flex-col gap-1">
                <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-tinta-suave">{g.titulo} ({pessoas.length})</p>
                {pessoas.length === 0 ? (
                  <p className="text-base text-tinta-suave">Ninguém.</p>
                ) : (
                  <ul className="flex flex-col gap-1">
                    {pessoas.map((p) => (
                      <li key={p.perfil_id} className="flex flex-wrap items-center gap-2 text-base">
                        {p.nome}
                        {podeCorrigir && (
                          <a href={`#corrigir-${p.perfil_id}`} aria-label={`Corrigir respostas de ${p.nome}`}
                             className="inline-flex min-h-11 items-center rounded-md px-1 text-base font-bold text-marca underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">Corrigir</a>
                        )}
                        {p.nao_respondeu && g.situacao === "sem_resposta" && (
                          <Etiqueta tom="atencao" icone="ajuda">Ainda não respondeu</Etiqueta>
                        )}
                        {p.respostas[d.id]?.preenchida_pelo_lider && (
                          <SeloDisponibilidade situacao={g.situacao} preenchidaPeloLider />
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </li>
      ))}
    </ul>
  );
}
