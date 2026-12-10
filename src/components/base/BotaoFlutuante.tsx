// Botão de criar (Novo informativo, Novo estudo) flutuando no canto, só abaixo de 1024 px, acima da barra inferior. A partir de
// 1024 px quem cria é um botão na linha do título (AbasDeSecao). Sempre com ícone E texto: botão só com "+" não diz o que cria.
import Link from "next/link";
import { Icone } from "./Icone";

export function BotaoFlutuante({ href, rotulo }: { href: string; rotulo: string }) {
  return (
    <Link
      href={href}
      data-botao-flutuante
      className="fixed bottom-[88px] right-4 z-20 inline-flex min-h-14 items-center gap-2 rounded-full bg-marca px-5 text-base font-bold text-white shadow-flutuante hover:bg-marca/90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca lg:hidden"
    >
      <Icone nome="mais" tamanho={22} />
      {rotulo}
    </Link>
  );
}
