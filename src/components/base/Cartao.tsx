// Cartão: o contêiner básico das telas (funcionalidade 021). Cartão clicável é UM `<a>` inteiro, nunca um botão dentro de link.
// `destaque` (fundo de marca) aparece no máximo uma vez por tela, para o que a pessoa precisa fazer agora.
import Link from "next/link";
import type { ReactNode } from "react";

export type VarianteCartao = "padrao" | "destaque" | "acao";

const FORMA: Record<VarianteCartao, string> = {
  padrao: "rounded-cartao border border-borda bg-superficie p-4 text-tinta",
  destaque: "rounded-destaque bg-marca p-5 text-na-marca",
  acao: "flex min-h-14 items-center gap-3 rounded-cartao border border-borda bg-superficie p-4 text-tinta hover:bg-fundo",
};
const FOCO = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca";

export const classesCartao = (variante: VarianteCartao = "padrao") => FORMA[variante];

type Comum = { variante?: VarianteCartao; className?: string; children: ReactNode };
type ComoBloco = Comum & { como?: "div" | "section" | "article"; href?: never };
type ComoLink = Comum & { como: "a"; href: string; "aria-label"?: string };

export function Cartao(props: ComoBloco | ComoLink) {
  const { variante = "padrao", className = "", children } = props;
  const classes = `${FORMA[variante]} ${className}`.trim();
  if (props.como === "a") {
    return (
      <Link href={props.href} aria-label={props["aria-label"]} className={`${classes} ${FOCO}`}>
        {children}
      </Link>
    );
  }
  const Marca = props.como ?? "div";
  return <Marca className={classes}>{children}</Marca>;
}
