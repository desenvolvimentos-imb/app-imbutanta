// Cartão de um ministério na lista: o selo com as iniciais, o nome, a descrição curta e a situação ("Desativado"), com o cartão inteiro
// como área de toque (≥ 44 px) que leva à central do ministério. É UM link (sem botão dentro de link).
import { Cartao } from "@/components/base/Cartao";
import { CirculoDeIniciais, iniciaisDeMinisterio } from "@/components/base/CirculoDeIniciais";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import type { Ministerio } from "@/lib/ministerios/consultas";

export function CartaoMinisterio({ ministerio }: { ministerio: Ministerio }) {
  return (
    <Cartao como="a" href={`/ministerios/${ministerio.id}`} variante="acao">
      <CirculoDeIniciais texto={iniciaisDeMinisterio(ministerio.nome)} tom="logo" />
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <span className="break-words text-[17px] font-extrabold leading-snug">{ministerio.nome}</span>
        {!ministerio.ativo && <Etiqueta tom="discreta">Desativado</Etiqueta>}
        {ministerio.descricao && <span className="text-sm text-tinta-suave">{ministerio.descricao}</span>}
      </span>
      <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
    </Cartao>
  );
}
