// Quadrado de data dos cartões de escala (021): mês abreviado em cima, dia grande embaixo. É só reforço visual: a data completa
// sempre aparece em texto ao lado, então o quadrado fica escondido do leitor de tela.
import { partesDaData } from "@/lib/escalas/datas";

export function DataEmQuadrado({ data }: { data: string }) {
  const partes = partesDaData(data);
  if (!partes) return null;
  return (
    <span aria-hidden="true" className="flex size-14 shrink-0 flex-col items-center justify-center rounded-controle bg-fundo leading-none text-tinta">
      <span className="text-xs font-bold tracking-[0.08em] text-tinta-suave">{partes.mes}</span>
      <span className="mt-0.5 font-titulo text-[26px] font-extrabold">{partes.dia}</span>
    </span>
  );
}
