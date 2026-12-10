// Logo da igreja dentro de um quadrado branco com borda (a logo é verde-azulada clara e some sobre o verde da marca).
// `alt` vazio quando o nome da igreja está escrito ao lado (a imagem é só decoração); com o nome completo nos outros casos.
import Image from "next/image";

export type TamanhoLogo = 36 | 40 | 64 | 88;

// A imagem é mais alta que larga (186 × 256). O tamanho dela é fixado em CSS (o `height: auto` padrão dos navegadores a esticaria para
// fora do quadrado), com a ALTURA em 66% do quadrado: sobram ~17% de respiro em cima e embaixo e a largura proporcional deixa folga dos lados.
const LARGURA_ORIGINAL = 186;
const ALTURA_ORIGINAL = 256;

export function LogoIgreja({ tamanho = 40, comNomeAoLado = false }: { tamanho?: TamanhoLogo; comNomeAoLado?: boolean }) {
  const altura = Math.round(tamanho * 0.66);
  const largura = Math.round((altura * LARGURA_ORIGINAL) / ALTURA_ORIGINAL);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[10px] border border-borda bg-white"
      style={{ width: tamanho, height: tamanho }}
    >
      <Image
        src="/logo/logo-verde-azulado.png"
        alt={comNomeAoLado ? "" : "Igreja Metodista no Butantã"}
        width={largura}
        height={altura}
        style={{ width: largura, height: altura }}
        className="object-contain"
        priority={tamanho >= 64}
      />
    </span>
  );
}
