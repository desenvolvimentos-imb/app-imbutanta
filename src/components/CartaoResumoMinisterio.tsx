// Cartão de um ministério em "Meus ministérios" (022): nome, descrição, o papel de quem vê e um RESUMO das pessoas (quantidade e
// líderes). Não lista todos os integrantes, então o cartão tem o mesmo tamanho com 3 ou com 60 pessoas; a lista completa está na
// página do ministério, para onde o cartão inteiro leva (o link "Abrir …" estica sobre o cartão).
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { CirculoDeIniciais, iniciaisDeMinisterio } from "@/components/base/CirculoDeIniciais";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { resumirLideres, textoQuantidade } from "@/lib/ministerios/resumo";

type Props = {
  id: string;
  nome: string;
  descricao: string | null;
  papel: "lider" | "participante";
  quantidade: number;
  lideres: string[];
};

const ROTULO_PAPEL = { lider: "Você lidera", participante: "Participante" } as const;

export function CartaoResumoMinisterio({ id, nome, descricao, papel, quantidade, lideres }: Props) {
  const textoLideres = resumirLideres(lideres);
  return (
    <section aria-labelledby={`min-${id}`} className={`${classesCartao()} relative flex h-full flex-col gap-3 hover:bg-fundo`}>
      <div className="flex items-center gap-3.5">
        <CirculoDeIniciais texto={iniciaisDeMinisterio(nome)} tom="logo" />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <h2 id={`min-${id}`} className="break-words text-[17px] leading-snug">
            {nome}
          </h2>
          <Etiqueta tom={papel === "lider" ? "neutra" : "discreta"}>{ROTULO_PAPEL[papel]}</Etiqueta>
        </div>
        <Link
          href={`/ministerios/${id}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-controle text-tinta-suave after:absolute after:inset-0 after:rounded-cartao focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-marca"
        >
          <span className="sr-only">Abrir {nome}</span>
          <Icone nome="seta" tamanho={20} />
        </Link>
      </div>
      {descricao && <p className="line-clamp-2 text-sm text-tinta-suave">{descricao}</p>}
      <p className="text-base">
        <span className="font-bold">{textoQuantidade(quantidade)}</span>
        {textoLideres && (
          <span className="line-clamp-2 break-words text-sm text-tinta-suave">
            {lideres.length === 1 ? "Líder" : "Líderes"}: {textoLideres}
          </span>
        )}
      </p>
    </section>
  );
}
