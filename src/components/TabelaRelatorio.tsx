// Relatório de participações: nome, quantidade e observações. No celular, um cartão com uma linha por pessoa; do
// tamanho "md" para cima, o envelope de tabela de sempre dos relatórios (028): título dentro, cabeçalho único e números à direita.
// A coluna "Observações" só existe quando alguma pessoa tem observação. É o mesmo dado nas duas apresentações.
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { EnvelopeDeTabela } from "@/components/padroes/EnvelopeDeTabela";
import type { LinhaRelatorio } from "@/lib/louvor/tipos";

const participacoes = (n: number) =>
  `${n} ${n === 1 ? "participação" : "participações"}`;

export function TabelaRelatorio({ linhas }: { linhas: LinhaRelatorio[] }) {
  if (linhas.length === 0) {
    return <EstadoVazio icone="pessoas" titulo="Ninguém participa deste ministério ainda." />;
  }
  const comObservacoes = linhas.some((l) => l.observacoes.trim() !== "");
  return (
    <EnvelopeDeTabela
      titulo="Participações por pessoa no mês"
      tituloSoNoComputador
      colunas={[
        { id: "nome", rotulo: "Nome", celula: (l: LinhaRelatorio) => l.nome },
        { id: "participacoes", rotulo: "Participações", numerica: true, largura: "md:w-40", celula: (l: LinhaRelatorio) => l.participacoes },
        ...(comObservacoes
          ? [{ id: "observacoes", rotulo: "Observações", celula: (l: LinhaRelatorio) => <span className="whitespace-pre-line">{l.observacoes}</span> }]
          : []),
      ]}
      linhas={linhas}
      chave={(l) => l.pessoaId}
      celular={
        /* Celular (022): uma linha por pessoa dentro de UM cartão, em vez de um cartão por pessoa. */
        <ul className="overflow-hidden rounded-cartao border border-borda bg-superficie md:hidden">
          {linhas.map((l, i) => (
            <li key={l.pessoaId} className={`flex flex-col gap-1.5 px-4 py-3 ${i > 0 ? "border-t border-linha-suave" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-base font-bold text-tinta">{l.nome}</p>
                <Etiqueta tom="neutra">{participacoes(l.participacoes)}</Etiqueta>
              </div>
              {l.observacoes && <p className="whitespace-pre-line text-sm text-tinta-suave">{l.observacoes}</p>}
            </li>
          ))}
        </ul>
      }
    />
  );
}
