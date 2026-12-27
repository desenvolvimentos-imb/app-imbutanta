// Um evento (uma ocorrência) numa lista em linhas: a linha inteira é UM link até o detalhe. O tipo aparece com ícone E texto,
// nunca só com cor; "Cancelado" é uma marca em texto (024, RF-005/RF-008). Quem usa põe os itens num cartão `CLASSES_LINHAS`.
import Link from "next/link";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { CLASSES_LINHA } from "@/components/base/Cartao";
import { DADOS_DO_TIPO, type Ocorrencia } from "@/lib/agenda/tipos";
import { diaCurto, rotuloDoDia, textoDoHorario } from "@/lib/agenda/formatar";

/** "Hoje" e "Amanhã" por extenso; as outras datas, curtas na tela e completas para o leitor de tela. */
export function DiaDoEvento({ data, hoje }: { data: string; hoje: string }) {
  const completo = rotuloDoDia(data, hoje);
  if (completo === "Hoje" || completo === "Amanhã") return <>{completo}</>;
  const curto = diaCurto(data);
  return (
    <>
      <span aria-hidden="true" className="flex flex-col">
        <span className="first-letter:uppercase">{curto.semana}</span>
        <span className="font-semibold text-tinta-suave">{curto.dia}</span>
      </span>
      <span className="sr-only">{completo}</span>
    </>
  );
}

export const CLASSES_COLUNA_DO_DIA = "w-16 shrink-0 text-[13px] font-extrabold leading-tight text-tinta";

/** `dia`: mostra a data na própria linha (quando a lista não é agrupada por dia). */
export function CartaoEvento({ o, dia }: { o: Ocorrencia; dia?: { hoje: string } }) {
  const tipo = DADOS_DO_TIPO[o.tipo];
  return (
    <Link href={`/agenda/${o.ocorrencia_id}`} data-testid="cartao-evento" className={`${CLASSES_LINHA} h-full`}>
      {dia && (
        <span className={CLASSES_COLUNA_DO_DIA}>
          <DiaDoEvento data={o.data} hoje={dia.hoje} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={`break-words text-base font-extrabold leading-snug text-tinta ${o.cancelada ? "line-through" : ""}`}>{o.titulo}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-tinta-suave">
          <span className="font-bold">{textoDoHorario(o)}</span>
          <span className="inline-flex items-center gap-1">
            <Icone nome={tipo.icone} tamanho={20} className="size-4" />
            {tipo.rotulo}
          </span>
          <span className="break-words">{[o.local, o.ministerio_nome ?? "Igreja toda"].filter(Boolean).join(" · ")}</span>
          {o.so_lideranca && <Etiqueta tom="discreta">Só liderança</Etiqueta>}
          {o.cancelada && <Etiqueta tom="atencao">Cancelado</Etiqueta>}
        </span>
      </span>
    </Link>
  );
}
