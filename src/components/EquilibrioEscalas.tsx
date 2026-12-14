// Equilíbrio das escalas (feature 020, RF-012 a RF-014): quantas vezes cada pessoa do ministério foi escalada no período, em ORDEM ALFABÉTICA (a ordem vem do banco e
// esta tela NÃO reordena). É só contagem: sem nota, sem classificação, sem destaque de "mais" ou "menos", sem recusas nem faltas. Só aparece na tela de quem já vê essas escalas;
// NÃO entra na planilha nem na impressão (por isso ninguém importa este arquivo além da tela).
import { EnvelopeDeTabela } from "@/components/padroes/EnvelopeDeTabela";
import { TEXTOS, textoVezes } from "@/lib/relatorios/texto";
import type { LinhaEquilibrio } from "@/lib/relatorios/tipos";

// 028: no computador é uma tabela no mesmo envelope das outras; no celular continua a lista de sempre. `className` leva o lugar na grade da tela.
export function EquilibrioEscalas({ linhas, className = "" }: { linhas: LinhaEquilibrio[]; className?: string }) {
  const comPosicao = linhas.map((l, i) => ({ ...l, posicao: i }));
  return (
    <EnvelopeDeTabela
      titulo="Equilíbrio das escalas"
      idDoTitulo="titulo-equilibrio"
      testId="equilibrio-escalas"
      className={`print:hidden ${className}`.trim()}
      intro={<p className="max-w-prose text-base text-tinta-suave">{TEXTOS.finalidadeEquilibrio}</p>}
      legenda="Quantas vezes cada pessoa foi escalada no período, em ordem alfabética"
      vazio="Nada neste período: este ministério não tem participantes nem escalas."
      colunas={[
        { id: "pessoa", rotulo: "Pessoa", celula: (l) => l.nome },
        { id: "vezes", rotulo: "Vezes escalada no período", numerica: true, largura: "md:w-56", celula: (l) => textoVezes(l.vezes) },
      ]}
      linhas={comPosicao}
      chave={(l) => `${l.nome}-${l.posicao}`}
      celular={
        <ul className="grid grid-cols-1 gap-x-6 gap-y-1 md:hidden">
          {linhas.map((l, i) => (
            <li key={`${l.nome}-${i}`} className="flex items-baseline justify-between gap-3 border-b border-borda py-2">
              <span className="break-words text-base text-tinta">{l.nome}</span>
              <span className="whitespace-nowrap text-base text-tinta-suave">{textoVezes(l.vezes)}</span>
            </li>
          ))}
        </ul>
      }
    />
  );
}
