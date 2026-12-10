// Opção de um filtro de lista (Todos, Gerais, um por ministério, Concluídos…), em forma de pílula-link: funciona sem JavaScript.
// A opção atual leva `aria-current="true"` e, além da cor, fundo cheio, texto em negrito e um "✓" desenhado: nunca só cor (021).
import Link from "next/link";
import { Icone } from "@/components/base/Icone";

const BASE =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 px-4 text-[15px] font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca";
const ATIVO = "border-marca bg-marca text-white";
const INATIVO = "border-borda-controle bg-superficie text-tinta hover:bg-marca-clara";

export function LinkDeFiltro({ href, ativo, children }: { href: string; ativo: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={ativo ? "true" : undefined} className={`${BASE} ${ativo ? ATIVO : INATIVO}`}>
      {ativo && <Icone nome="confirmar" tamanho={20} className="size-4" />}
      {children}
    </Link>
  );
}
