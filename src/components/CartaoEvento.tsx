// Um evento (uma ocorrência) na lista da Agenda: UM ÚNICO LINK com alvo grande até o detalhe. O tipo aparece com ícone E texto,
// nunca só com cor; "Cancelado" é uma marca em texto (024, RF-005/RF-008).
import Link from "next/link";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { classesCartao } from "@/components/base/Cartao";
import { DADOS_DO_TIPO, type Ocorrencia } from "@/lib/agenda/tipos";
import { textoDoHorario } from "@/lib/agenda/formatar";

export function CartaoEvento({ o }: { o: Ocorrencia }) {
  const tipo = DADOS_DO_TIPO[o.tipo];
  return (
    <Link
      href={`/agenda/${o.ocorrencia_id}`}
      data-testid="cartao-evento"
      className={`${classesCartao("padrao")} flex min-h-14 flex-col gap-1.5 hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca sm:p-5`}
    >
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-bold text-tinta-suave">
        <span>{textoDoHorario(o)}</span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1">
          <Icone nome={tipo.icone} tamanho={20} className="size-4" />
          {tipo.rotulo}
        </span>
        {o.so_lideranca && <Etiqueta tom="discreta">Só liderança</Etiqueta>}
        {o.cancelada && <Etiqueta tom="atencao">Cancelado</Etiqueta>}
      </span>
      <span className={`break-words text-[17px] font-extrabold leading-snug text-tinta ${o.cancelada ? "line-through" : ""}`}>{o.titulo}</span>
      <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-[15px] text-tinta-suave">
        {o.local && <span className="break-words">{o.local}</span>}
        <span>{o.ministerio_nome ?? "Igreja toda"}</span>
      </span>
    </Link>
  );
}
