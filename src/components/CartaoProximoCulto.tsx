// Cartão "Você serve no próximo culto" do Início (031, FR-012): só existe para quem está escalado.
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { classesBotao } from "@/components/estilos-botao";
import type { ProximoCulto } from "@/lib/cultos/tipos";
import { formatarDataPorExtenso, formatarHorario } from "@/lib/escalas/datas";

export function CartaoProximoCulto({ culto }: { culto: ProximoCulto }) {
  return (
    <section aria-labelledby="titulo-proximo-culto" className={`${classesCartao("padrao")} flex flex-col gap-3`}>
      <div className="flex flex-col gap-0.5">
        <h2 id="titulo-proximo-culto" className="font-titulo text-xl font-extrabold text-tinta">Você serve no próximo culto</h2>
        <p className="text-base font-semibold">{culto.titulo}</p>
        <p className="text-base text-tinta-suave">
          {formatarDataPorExtenso(culto.data)}{culto.hora_inicio ? ` · ${formatarHorario(culto.hora_inicio)}` : ""}
        </p>
        <ul>
          {culto.funcoes.map((f, i) => (
            <li key={i} className="text-base">{f.ministerio} · {f.funcao}</li>
          ))}
        </ul>
      </div>
      <Link href={`/cultos/${culto.ocorrencia_id}`} className={`${classesBotao("secundario")} sm:!w-auto sm:self-start sm:px-8`}>
        Ver o culto
      </Link>
    </section>
  );
}
