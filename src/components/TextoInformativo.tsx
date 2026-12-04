// Desenha o texto de um informativo a partir da árvore de `interpretarTexto`. Tudo vira elemento React
// (texto é escapado pelo React); NUNCA há HTML bruto aqui, então nada colado no texto executa (RF-009).
// Os estudos reaproveitam estas funções (`TextoEstudo`): título e itálico só aparecem na árvore quando as
// opções do interpretador estão ligadas, então nos informativos esses dois casos nunca acontecem.
import type { ReactNode } from "react";
import { interpretarTexto, type Bloco, type Inline } from "@/lib/informativos/texto";

export function desenharInline(filhos: Inline[]): ReactNode[] {
  return filhos.map((no, i) => {
    switch (no.tipo) {
      case "texto":
        return no.texto;
      case "quebra":
        return <br key={i} />;
      case "negrito":
        return <strong key={i}>{desenharInline(no.filhos)}</strong>;
      case "italico":
        return <em key={i}>{desenharInline(no.filhos)}</em>;
      case "link":
        return (
          <a
            key={i}
            href={no.href}
            target="_blank"
            rel="noopener noreferrer"
            className="break-words text-blue-800 underline underline-offset-2 hover:text-blue-950"
          >
            {desenharInline(no.filhos)}
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        );
    }
  });
}

export function desenharBloco(bloco: Bloco, i: number): ReactNode {
  if (bloco.tipo === "titulo") {
    return (
      <h2 key={i} className="break-words text-xl font-bold text-blue-900">
        {desenharInline(bloco.filhos)}
      </h2>
    );
  }
  if (bloco.tipo === "paragrafo") {
    return (
      <p key={i} className="break-words">
        {desenharInline(bloco.filhos)}
      </p>
    );
  }
  const Lista = bloco.ordenada ? "ol" : "ul";
  return (
    <Lista key={i} className={`${bloco.ordenada ? "list-decimal" : "list-disc"} flex flex-col gap-1 pl-6`}>
      {bloco.itens.map((item, j) => (
        <li key={j} className="break-words">
          {desenharInline(item)}
        </li>
      ))}
    </Lista>
  );
}

export function TextoInformativo({ texto }: { texto: string }) {
  return <div className="flex flex-col gap-3 text-lg leading-relaxed text-slate-900">{interpretarTexto(texto).map(desenharBloco)}</div>;
}
