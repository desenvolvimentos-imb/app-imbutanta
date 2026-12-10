// Um cartão da lista de trilhas (feature 019, RF-013): nome, descrição curta, "N passos" e o progresso da PRÓPRIA pessoa ("3 de 6"), com texto e símbolo
// (nunca só cor) e uma barra reforçando. Trilha concluída ganha "✓ Trilha concluída". Sem passos disponíveis: diz isso, nunca "0 de 0".
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { BarraDeProgresso } from "@/components/base/BarraDeProgresso";
import { Icone } from "@/components/base/Icone";
import type { TrilhaLista } from "@/lib/trilhas/consultas";
import { textoTrilha } from "@/lib/trilhas/texto";

export function ItemTrilha({ item }: { item: TrilhaLista }) {
  const t = textoTrilha({ disponiveis: item.disponiveis, concluidos: item.concluidos });
  return (
    <Link
      href={`/estudos/trilhas/${item.id}`}
      className={`${classesCartao("padrao")} flex h-full flex-col gap-2 hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca sm:p-5`}
      data-testid="item-trilha"
    >
      <span className="break-words text-[17px] font-extrabold leading-snug text-tinta">{item.nome}</span>
      {item.descricao && <span className="break-words text-[15px] leading-5 text-tinta-suave">{item.descricao}</span>}
      <span className="text-[13px] text-tinta-suave">{t.passos}</span>
      <span className="flex items-center gap-1.5 text-[15px] font-bold text-tinta" data-testid="item-trilha-progresso">
        {t.situacao === "concluida" && <Icone nome="confirmar" tamanho={20} className="size-4 text-sucesso-texto" />}
        {t.situacao === "concluida" ? `Trilha concluída (${t.resumo})` : t.resumo}
      </span>
      {t.situacao !== "sem_passos" && (
        <BarraDeProgresso
          valor={item.concluidos}
          total={item.disponiveis}
          rotulo={`Progresso em ${item.nome}`}
          textoDoValor={t.leitorDeTela}
          mostrarTexto={false}
        />
      )}
    </Link>
  );
}
