// Um cartão da lista de trilhas (feature 019, RF-013): nome, descrição curta, "N passos" e o progresso da PRÓPRIA pessoa ("3 de 6"), com texto e símbolo
// (nunca só cor) e uma barra reforçando. Trilha concluída ganha "✓ Trilha concluída". Sem passos disponíveis: diz isso, nunca "0 de 0".
import Link from "next/link";
import type { TrilhaLista } from "@/lib/trilhas/consultas";
import { textoTrilha } from "@/lib/trilhas/texto";

export function ItemTrilha({ item }: { item: TrilhaLista }) {
  const t = textoTrilha({ disponiveis: item.disponiveis, concluidos: item.concluidos });
  return (
    <Link
      href={`/estudos/trilhas/${item.id}`}
      className="flex h-full flex-col gap-2 rounded-lg border-2 border-slate-300 p-4 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      data-testid="item-trilha"
    >
      <span className="break-words text-lg font-semibold text-blue-950">{item.nome}</span>
      {item.descricao && <span className="break-words text-base text-slate-800">{item.descricao}</span>}
      <span className="text-sm text-slate-700">{t.passos}</span>
      <span className="text-base font-bold text-slate-900" data-testid="item-trilha-progresso">
        {t.situacao === "concluida" && <span aria-hidden="true">✓ </span>}
        {t.situacao === "concluida" ? `Trilha concluída (${t.resumo})` : t.resumo}
      </span>
      {t.situacao !== "sem_passos" && (
        <span
          role="progressbar"
          aria-label={`Progresso em ${item.nome}`}
          aria-valuemin={0}
          aria-valuemax={item.disponiveis}
          aria-valuenow={Math.min(item.concluidos, item.disponiveis)}
          aria-valuetext={t.leitorDeTela}
          className="block h-2 w-full overflow-hidden rounded-full border border-slate-500 bg-slate-100"
        >
          <span className="block h-full bg-blue-900" style={{ width: `${t.percentual}%` }} />
        </span>
      )}
    </Link>
  );
}
