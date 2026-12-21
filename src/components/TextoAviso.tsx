// Desenha o texto de um aviso a partir da árvore de `interpretarTexto`. Tudo vira elemento React
// (texto é escapado pelo React); NUNCA há HTML bruto aqui, então nada colado no texto executa (RF-009).
// Os estudos reaproveitam estas funções (`TextoEstudo`): título e itálico só aparecem na árvore quando as
// opções do interpretador estão ligadas, então nos avisos esses dois casos nunca acontecem.
import type { ReactNode } from "react";
import { TextoComReferencias } from "@/components/biblia/TextoComReferencias";
import type { Catalogo } from "@/lib/biblia/catalogo";
import { catalogoPublicado } from "@/lib/biblia/publicado";
import { interpretarTexto, type Bloco, type Inline } from "@/lib/avisos/texto";
import type { Anotacao } from "@/lib/biblia/validacao";

/**
 * Posição de cada pedaço de texto da árvore DENTRO do texto original (feature 030, T058). As anotações editoriais têm
 * deslocamentos do texto original; a árvore só traz os pedaços. Os pedaços aparecem na mesma ordem do original e são trechos
 * dele sem alteração, então a busca avança um cursor. Se algum pedaço não for achado, ele fica sem anotação (volta à detecção
 * automática: o pior caso é um link a mais, nunca um link errado).
 */
export type MapaDeAnotacoes = { original: string; anotacoes: readonly Anotacao[]; cursor: number };

export const criarMapaDeAnotacoes = (original: string, anotacoes: readonly Anotacao[] = []): MapaDeAnotacoes | undefined =>
  anotacoes.length ? { original, anotacoes, cursor: 0 } : undefined;

function anotacoesDoPedaco(mapa: MapaDeAnotacoes | undefined, pedaco: string): readonly Anotacao[] {
  if (!mapa) return [];
  const inicio = mapa.original.indexOf(pedaco, mapa.cursor);
  if (inicio < 0 || pedaco === "") return [];
  const fim = inicio + pedaco.length;
  mapa.cursor = fim;
  return mapa.anotacoes
    .filter((a) => a.inicio >= inicio && a.fim <= fim)
    .map((a) => ({ ...a, inicio: a.inicio - inicio, fim: a.fim - inicio }));
}

export function desenharInline(filhos: Inline[], dentroDeLink = false, catalogo: Catalogo = catalogoPublicado(), mapa?: MapaDeAnotacoes): ReactNode[] {
  return filhos.map((no, i) => {
    switch (no.tipo) {
      case "texto":
        // Referências bíblicas (feature 030): viram link só no texto comum; links, código e rótulos de link ficam como estão.
        // Dentro de um link já existente nunca se cria outro (sem aninhar link em link).
        {
          const anotacoes = anotacoesDoPedaco(mapa, no.texto); // sempre avança o cursor, também dentro de link
          return dentroDeLink ? no.texto : <TextoComReferencias key={i} texto={no.texto} catalogo={catalogo} anotacoes={anotacoes} />;
        }
      case "quebra":
        return <br key={i} />;
      case "negrito":
        return <strong key={i}>{desenharInline(no.filhos, dentroDeLink, catalogo, mapa)}</strong>;
      case "italico":
        return <em key={i}>{desenharInline(no.filhos, dentroDeLink, catalogo, mapa)}</em>;
      case "link":
        return (
          <a
            key={i}
            href={no.href}
            target="_blank"
            rel="noopener noreferrer"
            className="break-words rounded-sm text-marca underline underline-offset-2 hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
          >
            {desenharInline(no.filhos, true, catalogo, mapa)}
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        );
    }
  });
}

export function desenharBloco(bloco: Bloco, i: number, catalogo: Catalogo = catalogoPublicado(), mapa?: MapaDeAnotacoes): ReactNode {
  if (bloco.tipo === "titulo") {
    return (
      <h2 key={i} className="mt-2 break-words text-xl leading-snug text-tinta">
        {desenharInline(bloco.filhos, false, catalogo, mapa)}
      </h2>
    );
  }
  if (bloco.tipo === "paragrafo") {
    return (
      <p key={i} className="break-words">
        {desenharInline(bloco.filhos, false, catalogo, mapa)}
      </p>
    );
  }
  const Lista = bloco.ordenada ? "ol" : "ul";
  return (
    <Lista key={i} className={`${bloco.ordenada ? "list-decimal" : "list-disc"} flex flex-col gap-1.5 pl-6 marker:text-marca`}>
      {bloco.itens.map((item, j) => (
        <li key={j} className="break-words">
          {desenharInline(item, false, catalogo, mapa)}
        </li>
      ))}
    </Lista>
  );
}

export function TextoAviso({ texto, catalogo = catalogoPublicado(), anotacoes }: { texto: string; catalogo?: Catalogo; anotacoes?: readonly Anotacao[] }) {
  const mapa = criarMapaDeAnotacoes(texto, anotacoes);
  return (
    <div className="flex flex-col gap-4 text-[17px] leading-[27px] text-tinta">
      {interpretarTexto(texto).map((b, i) => desenharBloco(b, i, catalogo, mapa))}
    </div>
  );
}
