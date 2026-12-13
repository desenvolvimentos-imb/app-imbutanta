// Faixa de atenção do ministério (027): só o que espera ação, cada item levando direto ao lugar de resolver. Sem pendência, não desenha nada.
import Link from "next/link";
import { Icone } from "@/components/base/Icone";
import type { ItemDeAtencao } from "@/lib/ministerios/organizacao";

export type ItemComLink = ItemDeAtencao & { href: string };

export function FaixaDeAtencao({ itens }: { itens: ItemComLink[] }) {
  if (itens.length === 0) return null;
  return (
    <section aria-label="O que precisa de atenção" className="overflow-hidden rounded-cartao border border-borda bg-superficie">
      <ul>
        {itens.map((i, n) => (
          <li key={i.id} className={n > 0 ? "border-t border-linha-suave" : ""}>
            <Link href={i.href} className="flex min-h-14 items-center gap-3 px-4 py-3 text-base font-bold text-tinta hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-marca">
              <span className="flex-1">{i.texto}</span>
              <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
