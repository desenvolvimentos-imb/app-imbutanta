// "Ver informativos arquivados" / "Ver estudos arquivados": o link-ação no fim da lista (021). Os arquivados são raros, então
// deixaram de ser uma aba (que ocupava lugar no controle segmentado) e viraram este link. Os endereços são os mesmos de sempre.
import Link from "next/link";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";

const DESTINOS = {
  informativos: { href: "/informativos/arquivados", texto: "Ver informativos arquivados" },
  estudos: { href: "/estudos/arquivados", texto: "Ver estudos arquivados" },
} as const;

export function LinkArquivados({ area }: { area: keyof typeof DESTINOS }) {
  const d = DESTINOS[area];
  return (
    <p className="flex justify-center">
      <Link href={d.href} className={`${classesBotao("link")} gap-1 no-underline`}>
        {d.texto}
        <Icone nome="seta" tamanho={20} />
      </Link>
    </p>
  );
}
