// A tela "não existe / não está disponível" (informativo, estudo, trilha, quiz): bloco centralizado do guia (3.13) com o título
// como `<h1>` (é a única tela da página), a frase e UM caminho de volta. Os textos são sempre os mesmos para "não existe" e "sem
// permissão": nada além disso é revelado, por isso quem usa não varia o texto conforme o caso.
import Link from "next/link";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";

export function BlocoNaoDisponivel({ titulo, texto, href, rotuloLink }: { titulo: string; texto: string; href: string; rotuloLink: string }) {
  return (
    <section className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <span aria-hidden="true" className="flex size-26 items-center justify-center rounded-full bg-marca-clara text-marca">
        <Icone nome="informacao" tamanho={24} className="size-11" />
      </span>
      <h1 className="text-[21px] leading-tight text-tinta">{titulo}</h1>
      <p className="w-[min(100%,300px)] text-base text-tinta-suave">{texto}</p>
      <div className="mt-1 w-[min(100%,300px)]">
        <Link href={href} className={classesBotao("primario")}>
          {rotuloLink}
        </Link>
      </div>
    </section>
  );
}
