// Resumo dos informativos na tela inicial (RF-032): até 5 itens (fixados primeiro, depois os mais recentes) que
// a pessoa pode ler, e o acesso à lista completa. QUEM pode ler cada um é decidido pelo banco.
// Visual da 021: o título da seção e o link "Ver todos" na mesma linha; os itens em 1 coluna no celular e 2 a partir de 640 px
// (aqui não vale a grade de 3 colunas da lista completa: o resumo divide a fileira com o cartão de estudo, por CSS).
import Link from "next/link";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { ItemInformativo } from "@/components/ItemInformativo";
import type { ItemDaLista } from "@/lib/informativos/consultas";

/** Quantos itens a tela inicial pede (a página lê a lista junto das contagens e entrega os itens aqui). */
export const LIMITE_INFORMATIVOS_INICIO = 5;

export function SecaoInformativosInicio({ itens }: { itens: ItemDaLista[] }) {
  return (
    <section aria-labelledby="titulo-informativos" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="titulo-informativos" className="font-titulo text-xl font-extrabold text-tinta">
          Informativos
        </h2>
        <Link href="/informativos" className={`${classesBotao("link")} inline-flex items-center gap-1 no-underline`}>
          Ver todos
          <Icone nome="seta" tamanho={20} />
        </Link>
      </div>
      {itens.length === 0 ? (
        <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Nenhum informativo no momento.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {itens.map((item) => (
            <li key={item.id}>
              <ItemInformativo item={item} compacto />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
