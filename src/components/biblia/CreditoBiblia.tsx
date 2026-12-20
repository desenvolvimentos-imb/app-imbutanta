// CRÉDITO DA VERSÃO (feature 030, FR-004; CC BY 3.0 BR da BLIVRE, ADR 0043): texto de atribuição da versão e links clicáveis para a fonte e a licença.
// Usado junto ao leitor e na janela de consulta. Só apresentação; links externos abrem em outra aba sem passar a origem. Não sugere apoio dos autores.
type Props = { atribuicao: string; links?: readonly { rotulo: string; url: string }[] };

export function CreditoBiblia({ atribuicao, links = [] }: Props) {
  return (
    <div data-atribuicao className="flex flex-col gap-1 border-t border-borda pt-3 text-[13px] leading-5 text-tinta-suave">
      <p>{atribuicao}</p>
      {links.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {links.map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                {l.rotulo}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
