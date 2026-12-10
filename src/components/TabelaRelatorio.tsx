// Relatório de participações: nome, quantidade e observações. No celular, um cartão por pessoa; do
// tamanho "md" para cima, uma tabela de trabalho (cartão de raio 24, cabeçalho em `th scope="col"`). A coluna de
// observações fica vazia quando não há o que justificar. Só o conteúdo muda de forma; é o mesmo dado nas duas apresentações.
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { TabelaDeTrabalho } from "@/components/padroes/TabelaDeTrabalho";
import type { LinhaRelatorio } from "@/lib/louvor/tipos";

const participacoes = (n: number) =>
  `${n} ${n === 1 ? "participação" : "participações"}`;

const CABECALHO = "bg-cabecalho-tabela px-4 py-3 text-[13px] font-bold text-tinta-suave";

export function TabelaRelatorio({ linhas }: { linhas: LinhaRelatorio[] }) {
  if (linhas.length === 0) {
    return <EstadoVazio icone="pessoas" titulo="Ninguém participa deste ministério ainda." />;
  }
  return (
    <>
      <ul className="flex flex-col gap-3 md:hidden">
        {linhas.map((l) => (
          <li
            key={l.pessoaId}
            className="flex flex-col gap-2 rounded-cartao border border-borda bg-superficie p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-base font-bold text-tinta">{l.nome}</p>
              <Etiqueta tom="neutra">{participacoes(l.participacoes)}</Etiqueta>
            </div>
            {l.observacoes && (
              <p className="whitespace-pre-line text-sm text-tinta-suave">
                {l.observacoes}
              </p>
            )}
          </li>
        ))}
      </ul>
      <TabelaDeTrabalho
        className="hidden md:block"
        rotulo="Participações por pessoa no mês"
      >
        <table className="w-full border-collapse text-left text-base">
          <caption className="sr-only">Participações por pessoa no mês</caption>
          <thead>
            <tr className="border-b border-borda">
              <th scope="col" className={CABECALHO}>
                Nome
              </th>
              <th scope="col" className={CABECALHO}>
                Participações
              </th>
              <th scope="col" className={CABECALHO}>
                Observações
              </th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr
                key={l.pessoaId}
                className="border-b border-linha-suave align-top last:border-b-0"
              >
                <th scope="row" className="px-4 py-3.5 font-bold text-tinta">
                  {l.nome}
                </th>
                <td className="px-4 py-3.5 text-tinta">{l.participacoes}</td>
                <td className="whitespace-pre-line px-4 py-3.5 text-tinta">{l.observacoes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TabelaDeTrabalho>
    </>
  );
}
