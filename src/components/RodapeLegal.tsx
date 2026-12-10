import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";

// Links para as páginas públicas de privacidade e termos, mostrados nas telas sem login.
export function RodapeLegal() {
  return (
    <nav aria-label="Informações legais" className="flex justify-center gap-4 text-sm">
      <Link href="/privacidade" className="inline-flex min-h-11 items-center py-2 font-medium text-marca underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">
        Política de Privacidade
      </Link>
      <Link href="/termos" className="inline-flex min-h-11 items-center py-2 font-medium text-marca underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">
        Termos de Uso
      </Link>
    </nav>
  );
}

// A mesma navegação como cartão ao lado do texto, nas próprias páginas legais (coluna lateral de `LeituraComLateral`). A página aberta
// aparece sem link, marcada com `aria-current`.
export function NavegacaoLegal({ atual }: { atual: "privacidade" | "termos" }) {
  const itens = [
    { chave: "privacidade", href: "/privacidade", rotulo: "Política de Privacidade" },
    { chave: "termos", href: "/termos", rotulo: "Termos de Uso" },
  ] as const;
  return (
    <nav aria-label="Informações legais" className={`${classesCartao()} flex flex-col gap-1 text-base leading-snug`}>
      <p className="text-sm font-bold text-tinta-suave">Informações legais</p>
      {itens.map((i) =>
        i.chave === atual ? (
          <span key={i.chave} aria-current="page" className="inline-flex min-h-11 items-center font-extrabold text-tinta">
            {i.rotulo}
          </span>
        ) : (
          <Link
            key={i.chave}
            href={i.href}
            className="inline-flex min-h-11 items-center font-medium text-marca underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
          >
            {i.rotulo}
          </Link>
        ),
      )}
    </nav>
  );
}
