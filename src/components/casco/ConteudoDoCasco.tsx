"use client";
// A área de conteúdo (`<main>`) do casco. É de cliente só para saber em qual tela está e marcar, em `data-titulo-no-casco`, as
// telas de topo (as que são uma aba da seção): nelas o título grande é desenhado pelo cabeçalho (celular) ou pela linha de título
// (computador), e o `<h1>` da própria página continua no HTML, escondido só VISUALMENTE por uma regra de `globals.css`. Assim leitor
// de tela e testes seguem achando o mesmo título, sem a tela mostrar o título duas vezes (decisão D9).
//
// As folgas de baixo (`pb-*`) vêm do CSS: `:has()` vê se a tela tem barra fixa de ação ou botão flutuante, sem JavaScript.
import { usePathname } from "next/navigation";
import { EsqueletoDaForma } from "@/components/padroes/Esqueleto";
import { formaDoEsqueleto } from "@/lib/navegacao/forma-esqueleto";
import { abasDe } from "@/lib/navegacao/rotas";
import { useDestinoLento } from "./destino-lento";

export function ConteudoDoCasco({ children }: { children: React.ReactNode }) {
  const topo = abasDe(usePathname()) !== null;
  // Navegação lenta (passou de ~150 ms): o conteúdo da tela de partida sai de cena e entra o esqueleto da tela de destino. O casco
  // (cabeçalho, navegação, abas) não muda. O conteúdo só fica escondido por CSS (`main[data-esqueleto]`), sem desmontar nada.
  const destino = useDestinoLento();
  const forma = destino ? formaDoEsqueleto(destino) : null;
  return (
    <main
      id="conteudo"
      tabIndex={-1}
      data-titulo-no-casco={topo ? "" : undefined}
      data-esqueleto={forma ? "" : undefined}
      // A barra inferior é fixa: a folga `pb-24` impede que ela cubra o fim da tela. Com barra de ação a folga é `pb-28`; com o botão flutuante, `pb-36`.
      className="mx-auto flex w-full max-w-[90rem] flex-1 flex-col gap-4 px-4 pb-24 pt-4 group-has-[[data-barra-de-acao]]/casco:max-lg:pb-28 group-has-[[data-botao-flutuante]]/casco:max-lg:pb-36 focus:outline-none lg:px-8 lg:pb-10"
    >
      {children}
      {forma && <EsqueletoDaForma forma={forma} />}
    </main>
  );
}
