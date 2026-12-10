// Tabela que vira lista empilhada no celular (feature 020, RF-029): sem rolagem horizontal obrigatória. No computador é uma tabela com cabeçalhos e legenda, que
// usa a largura sem esticar as linhas. Componente puro (sem estado): vale na tela, na impressão e no servidor. As duas versões ficam no HTML, mas só uma aparece por vez
// (a outra fica `display: none`, então o leitor de tela lê uma só).
export type ColunaTabela = { chave: string; titulo: string };
export type LinhaTabela = { chave: string; celulas: Record<string, React.ReactNode> };

export function TabelaEmpilhavel({ legenda, colunas, linhas, vazio }: { legenda: string; colunas: ColunaTabela[]; linhas: LinhaTabela[]; vazio?: string }) {
  if (linhas.length === 0) {
    return vazio ? <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">{vazio}</p> : null;
  }
  return (
    <>
      <div className="hidden overflow-hidden rounded-cartao border border-borda bg-superficie md:block print:block print:rounded-none print:border-0">
      <table className="w-full border-collapse text-left text-base">
        <caption className="sr-only">{legenda}</caption>
        <thead>
          <tr className="border-b border-borda bg-cabecalho-tabela text-[13px] text-tinta-suave">
            {colunas.map((c) => (
              <th key={c.chave} scope="col" className="px-3 py-2 font-bold">
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.chave} className="border-b border-linha-suave align-top print:break-inside-avoid">
              {colunas.map((c, i) =>
                i === 0 ? (
                  <th key={c.chave} scope="row" className="break-words px-3 py-2.5 font-bold text-tinta">
                    {l.celulas[c.chave]}
                  </th>
                ) : (
                  <td key={c.chave} className="px-3 py-2.5">
                    {l.celulas[c.chave]}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <ul aria-label={legenda} className="flex flex-col gap-3 md:hidden print:hidden">
        {linhas.map((l) => (
          <li key={l.chave} className="rounded-cartao border border-borda bg-superficie p-4">
            <dl className="flex flex-col gap-1">
              {colunas.map((c, i) => (
                <div key={c.chave} className={i === 0 ? "" : "flex flex-wrap gap-x-2"}>
                  <dt className={i === 0 ? "sr-only" : "text-sm font-bold text-tinta-suave"}>{c.titulo}</dt>
                  <dd className={i === 0 ? "break-words text-lg font-bold text-tinta" : "text-base text-tinta"}>{l.celulas[c.chave]}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
