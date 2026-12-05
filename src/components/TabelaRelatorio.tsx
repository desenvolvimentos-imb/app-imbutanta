// Relatório de participações: nome, quantidade e observações. No celular, um cartão por pessoa; do
// tamanho "md" para cima, uma tabela. A coluna de observações fica vazia quando não há o que
// justificar. Só o conteúdo muda de forma; é o mesmo dado nas duas apresentações.
import { TabelaDeTrabalho } from "@/components/padroes/TabelaDeTrabalho";
import type { LinhaRelatorio } from "@/lib/louvor/tipos";

const participacoes = (n: number) =>
  `${n} ${n === 1 ? "participação" : "participações"}`;

export function TabelaRelatorio({ linhas }: { linhas: LinhaRelatorio[] }) {
  if (linhas.length === 0) {
    return (
      <p className="rounded-lg bg-slate-100 p-4 text-lg">
        Ninguém participa deste ministério ainda.
      </p>
    );
  }
  return (
    <>
      <ul className="flex flex-col gap-3 md:hidden">
        {linhas.map((l) => (
          <li
            key={l.pessoaId}
            className="flex flex-col gap-1 rounded-lg border border-slate-400 p-4"
          >
            <p className="text-lg font-semibold">{l.nome}</p>
            <p className="text-base">{participacoes(l.participacoes)}</p>
            {l.observacoes && (
              <p className="whitespace-pre-line text-base text-slate-800">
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
            <tr className="border-b border-slate-500">
              <th scope="col" className="p-2">
                Nome
              </th>
              <th scope="col" className="p-2">
                Participações
              </th>
              <th scope="col" className="p-2">
                Observações
              </th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr
                key={l.pessoaId}
                className="border-b border-slate-300 align-top"
              >
                <th scope="row" className="p-2 font-semibold">
                  {l.nome}
                </th>
                <td className="p-2">{l.participacoes}</td>
                <td className="whitespace-pre-line p-2">{l.observacoes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TabelaDeTrabalho>
    </>
  );
}
