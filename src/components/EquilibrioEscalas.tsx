// Equilíbrio das escalas (feature 020, RF-012 a RF-014): quantas vezes cada pessoa do ministério foi escalada no período, em ORDEM ALFABÉTICA (a ordem vem do banco e
// esta tela NÃO reordena). É só contagem: sem nota, sem classificação, sem destaque de "mais" ou "menos", sem recusas nem faltas. Só aparece na tela de quem já vê essas escalas;
// NÃO entra na planilha nem na impressão (por isso ninguém importa este arquivo além da tela).
import { TEXTOS, textoVezes } from "@/lib/relatorios/texto";
import type { LinhaEquilibrio } from "@/lib/relatorios/tipos";

export function EquilibrioEscalas({ linhas }: { linhas: LinhaEquilibrio[] }) {
  return (
    <section aria-labelledby="titulo-equilibrio" className="flex flex-col gap-3 print:hidden" data-testid="equilibrio-escalas">
      <h2 id="titulo-equilibrio" className="font-titulo text-[21px] leading-snug">
        Equilíbrio das escalas
      </h2>
      <p className="max-w-prose text-base text-tinta-suave">{TEXTOS.finalidadeEquilibrio}</p>
      {linhas.length === 0 ? (
        <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Nada neste período: este ministério não tem participantes nem escalas.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-2 xl:grid-cols-3">
          {linhas.map((l, i) => (
            <li key={`${l.nome}-${i}`} className="flex items-baseline justify-between gap-3 border-b border-borda py-2">
              <span className="break-words text-base text-tinta">{l.nome}</span>
              <span className="whitespace-nowrap text-base text-tinta-suave">{textoVezes(l.vezes)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
