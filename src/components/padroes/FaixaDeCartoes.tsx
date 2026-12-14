// Faixa única de cartões-resumo (028, História 11): no computador (≥ 768 px) todos os cartões ocupam UMA faixa, com o mesmo número de colunas por largura
// (`colunasDaFaixa`), sem cartão sozinho nem buraco. No celular e na impressão ela não existe: cada `GrupoDaFaixa` volta a ser a grade de sempre
// (1 coluna, 2 a partir de 640 px, 2 na impressão) e o `TituloDoGrupo` reaparece acima dele. Regra do padrão: toda classe que muda a aparência é
// `md:`/`lg:`/`xl:`/`2xl:` ou `print:`.
// Uso: <FaixaDeCartoes total={n} rotulo="…"> com, dentro, `TituloDoGrupo`, `GrupoDaFaixa` (cujos filhos diretos são os cartões) e, se precisar, um
// aviso (<p className="md:basis-full print:basis-auto">). `total` é a quantidade de cartões de todos os grupos.
import type { ReactNode } from "react";
import { colunasDaFaixa } from "@/lib/relatorios/faixa";

export function FaixaDeCartoes({ total, rotulo, children }: { total: number; rotulo: string; children: ReactNode }) {
  const { classes } = colunasDaFaixa(total);
  return (
    <div role="group" aria-label={rotulo} data-testid="faixa-de-cartoes" className={`flex flex-col gap-3 md:flex-row md:flex-wrap print:flex-col print:flex-nowrap ${classes}`}>
      {children}
    </div>
  );
}

/** Um bloco de cartões (por assunto). No computador desaparece da árvore visual (`contents`) e os cartões entram direto na faixa. */
export function GrupoDaFaixa({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={rotulo} data-grupo-da-faixa className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:contents print:grid print:grid-cols-2">
      {children}
    </div>
  );
}

/** O título do assunto: aparece no celular e na impressão; no computador a faixa é única e o título some. */
export function TituloDoGrupo({ children }: { children: ReactNode }) {
  return <h2 className="mt-3 font-titulo text-[21px] leading-snug first:mt-0 md:hidden print:block print:break-after-avoid">{children}</h2>;
}
