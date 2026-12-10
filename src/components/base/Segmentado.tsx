// Controle segmentado: as abas de uma área (2 ou 3 opções) e os pequenos seletores como "Próximas / Passadas". Opções de LARGURA
// IGUAL que dividem a linha, então não existe rolagem lateral nem aba escondida. A atual leva `aria-current="page"`, texto de
// marca em negrito e sombra: forma, não só cor. Quem monta decide qual é a atual (a aba cujo endereço é o da tela).
//
// Texto curto: onde o nome inteiro não cabe ("Minhas escalas"), a tela mostra o `rotuloCurto` e o nome COMPLETO fica no texto para
// leitor de tela (`sr-only`), então o nome acessível do link é sempre o completo. (Não usamos `aria-label`: ele apagaria o texto
// do contador de pendências que vem junto.)
import Link from "next/link";
import type { ReactNode } from "react";

export type OpcaoSegmentada = {
  rotulo: string;
  rotuloCurto?: string;
  href: string;
  atual: boolean;
  /** Selo de quantidade (já com o texto para leitor de tela), mostrado no canto de cima da opção. */
  contador?: ReactNode;
};

export function Segmentado({ rotuloDoGrupo, opcoes, className = "" }: { rotuloDoGrupo: string; opcoes: readonly OpcaoSegmentada[]; className?: string }) {
  return (
    <nav aria-label={rotuloDoGrupo} className={className}>
      <ul className="flex gap-1 rounded-controle bg-trilho p-1">
        {opcoes.map((o) => (
          <li key={o.href} className="min-w-0 flex-1">
            <Link
              href={o.href}
              aria-current={o.atual ? "page" : undefined}
              className={`relative flex min-h-11 items-center justify-center gap-1 rounded-[11px] px-1.5 text-center text-sm leading-tight focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca ${
                o.atual ? "bg-superficie font-extrabold text-marca shadow-seletor" : "font-bold text-tinta-suave hover:bg-superficie/60"
              }`}
            >
              {o.rotuloCurto ? (
                <>
                  <span className="sr-only">{o.rotulo}</span>
                  <span aria-hidden="true">{o.rotuloCurto}</span>
                </>
              ) : (
                o.rotulo
              )}
              {o.contador && <span className="absolute -top-2 right-1">{o.contador}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
