// O resumo de progresso (feature 017, RF-009 a RF-013): "X de Y concluídos", a barra com texto equivalente para leitor de tela, a nota
// sobre estudos novos e, no início, o atalho "Continuar". O número e o texto aparecem SEMPRE (a barra é só reforço, nunca só cor).
// Componente de servidor: recebe os números já lidos (uma chamada só).
import Link from "next/link";
import { textoProgresso } from "@/lib/progresso/texto";

const LINK =
  "inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-base font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";
const LINK_CHEIO =
  "inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-900 px-4 text-base font-semibold text-white hover:bg-blue-950 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";

export function ResumoProgresso({
  total,
  concluidos,
  continuar = null,
  linkMeuProgresso = false,
  titulo = "Seu progresso nos estudos",
  comNota = true,
}: {
  total: number;
  concluidos: number;
  /** O estudo não concluído mais recente que a pessoa pode ler ("Continuar"). */
  continuar?: { id: string; titulo: string } | null;
  /** Mostra o link para a tela "Meu progresso" (não repete na própria tela). */
  linkMeuProgresso?: boolean;
  titulo?: string;
  comNota?: boolean;
}) {
  const t = textoProgresso({ total, concluidos });
  return (
    <section aria-labelledby="titulo-resumo-progresso" className="flex flex-col gap-2 rounded-lg border-2 border-slate-300 p-4" data-testid="resumo-progresso">
      <h2 id="titulo-resumo-progresso" className="text-lg font-semibold text-slate-900">
        {titulo}
      </h2>
      <p className="text-xl font-bold text-blue-950" data-testid="resumo-progresso-texto">
        {t.resumo}
      </p>
      {t.situacao !== "sem_estudos" && (
        <div
          role="progressbar"
          aria-label="Estudos concluídos"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={Math.min(concluidos, total)}
          aria-valuetext={t.leitorDeTela}
          className="h-3 w-full overflow-hidden rounded-full border border-slate-500 bg-slate-100"
        >
          <div className="h-full bg-blue-900" style={{ width: `${t.percentual}%` }} />
        </div>
      )}
      {t.acolhimento && <p className="text-base text-slate-900">{t.acolhimento}</p>}
      {comNota && <p className="text-sm text-slate-700">{t.nota}</p>}
      {(continuar || linkMeuProgresso) && (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {continuar && (
            <Link href={`/estudos/${continuar.id}`} className={LINK_CHEIO} data-testid="continuar-estudo">
              <span className="break-words">Continuar: {continuar.titulo}</span>
            </Link>
          )}
          {linkMeuProgresso && (
            <Link href="/estudos/meu-progresso" className={LINK}>
              Meu progresso
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
