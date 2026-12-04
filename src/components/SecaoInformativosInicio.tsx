// Resumo dos informativos na tela inicial (RF-032): até 5 itens (fixados primeiro, depois os mais recentes) que
// a pessoa pode ler, e o acesso à lista completa. QUEM pode ler cada um é decidido pelo banco.
import Link from "next/link";
import { ItemInformativo } from "@/components/ItemInformativo";
import type { ItemDaLista } from "@/lib/informativos/consultas";

/** Quantos itens a tela inicial pede (a página lê a lista junto das contagens e entrega os itens aqui). */
export const LIMITE_INFORMATIVOS_INICIO = 5;

export function SecaoInformativosInicio({ itens }: { itens: ItemDaLista[] }) {
  return (
    <section aria-labelledby="titulo-informativos" className="flex flex-col gap-3">
      <h2 id="titulo-informativos" className="text-lg font-semibold">
        Informativos
      </h2>
      {itens.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800">Nenhum informativo no momento.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {itens.map((item) => (
            <li key={item.id}>
              <ItemInformativo item={item} compacto />
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/informativos"
        className="flex min-h-14 items-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50"
      >
        Ver todos
      </Link>
    </section>
  );
}
