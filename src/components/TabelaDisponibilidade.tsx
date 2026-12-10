// Visão em tabela da grade: pessoa por linha, data por coluna. A primeira coluna (nome) fica fixa e
// só a tabela rola na horizontal, nunca a página inteira. O `relative` prende os textos só para
// leitor de tela (`sr-only`, posição absoluta) dentro da área rolável; sem ele, eles ficam fora dela
// e alargam a página.
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { TabelaDeTrabalho } from "@/components/padroes/TabelaDeTrabalho";
import { SeloDisponibilidade } from "@/components/SeloDisponibilidade";
import type { GradeConsulta } from "@/lib/disponibilidade/consultas";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";

export function TabelaDisponibilidade({ grade, podeCorrigir = false }: { grade: GradeConsulta; podeCorrigir?: boolean }) {
  // Funções que aparecem em alguma data, na ordem do banco (nome).
  const funcoes = grade.datas[0]?.por_funcao ?? [];
  return (
    <TabelaDeTrabalho primeiraColunaFixa rotulo="Grade de disponibilidade" className="relative">
      <table className="min-w-full border-collapse text-left text-base">
        <caption className="sr-only">Respostas de disponibilidade por pessoa e por data</caption>
        <thead>
          <tr className="bg-cabecalho-tabela text-[13px] text-tinta-suave">
            <th scope="col" className="sticky left-0 z-10 min-w-40 bg-cabecalho-tabela px-4 py-3 font-bold">Participante</th>
            {grade.datas.map((d) => (
              <th key={d.id} scope="col" className="min-w-36 px-4 py-3 font-bold">
                {formatarDataConsulta(d.data)}
                {d.rotulo && <span className="block text-sm font-normal text-tinta-suave">{d.rotulo}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grade.participantes.map((p) => (
            <tr key={p.perfil_id} className="border-t border-linha-suave align-top">
              <th scope="row" className="sticky left-0 z-10 bg-superficie px-4 py-3 font-bold">
                {p.nome}
                {podeCorrigir && (
                  <a href={`#corrigir-${p.perfil_id}`} aria-label={`Corrigir respostas de ${p.nome}`}
                     className="mt-1 flex min-h-11 items-center rounded-md text-base font-bold text-marca underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">Corrigir</a>
                )}
                {p.nao_respondeu && (
                  <span className="mt-1 block"><Etiqueta tom="atencao" icone="ajuda">Ainda não respondeu</Etiqueta></span>
                )}
                {p.observacao && <span className="mt-1 block text-sm font-normal text-tinta-suave">“{p.observacao}”</span>}
              </th>
              {grade.datas.map((d) => {
                const c = p.respostas[d.id];
                return (
                  <td key={d.id} className="px-4 py-3">
                    <SeloDisponibilidade situacao={c?.resposta ?? "sem_resposta"} preenchidaPeloLider={c?.preenchida_pelo_lider} />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-borda bg-cabecalho-tabela font-bold">
            <th scope="row" className="sticky left-0 z-10 bg-cabecalho-tabela px-4 py-3">Disponíveis</th>
            {grade.datas.map((d) => <td key={d.id} className="px-4 py-3">{d.disponiveis}</td>)}
          </tr>
          {funcoes.map((f) => (
            <tr key={f.funcao_id} className="border-t border-linha-suave">
              <th scope="row" className="sticky left-0 z-10 bg-superficie px-4 py-3 font-normal">{f.funcao}</th>
              {grade.datas.map((d) => {
                const item = d.por_funcao.find((x) => x.funcao_id === f.funcao_id);
                return (
                  <td key={d.id} className={`px-4 py-3 ${item?.faltando ? "font-bold text-erro-texto" : ""}`}>
                    {item?.faltando && <Icone nome="alerta" className="mr-1 inline size-4 align-text-bottom" />}
                    {item?.disponiveis ?? 0}
                    {item?.faltando && <span className="sr-only"> (sem disponíveis)</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tfoot>
      </table>
    </TabelaDeTrabalho>
  );
}
