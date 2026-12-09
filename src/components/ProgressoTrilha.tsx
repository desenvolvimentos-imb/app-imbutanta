// O progresso na trilha (feature 019, RF-013, RF-017, RF-034): "3 de 6 passos concluídos", a barra com texto equivalente para leitor de tela e,
// quando todos os passos disponíveis estão concluídos, "Trilha concluída" com mensagem acolhedora. O número e o texto aparecem SEMPRE (a barra é só reforço,
// nunca só cor). Componente de servidor: recebe os números já lidos.
import { textoTrilha } from "@/lib/trilhas/texto";

export function ProgressoTrilha({ disponiveis, concluidos, titulo = "Seu progresso na trilha", comAcolhimento = true }: { disponiveis: number; concluidos: number; titulo?: string; comAcolhimento?: boolean }) {
  const t = textoTrilha({ disponiveis, concluidos });
  return (
    <section aria-labelledby="titulo-progresso-trilha" className="flex flex-col gap-2 rounded-lg border-2 border-slate-300 p-4" data-testid="progresso-trilha">
      <h2 id="titulo-progresso-trilha" className="text-lg font-semibold text-slate-900">
        {t.titulo ? (
          <>
            <span aria-hidden="true">✓ </span>
            {t.titulo}
          </>
        ) : (
          titulo
        )}
      </h2>
      <p className="text-xl font-bold text-blue-950" data-testid="progresso-trilha-texto">
        {t.resumo}
      </p>
      {t.situacao !== "sem_passos" && (
        <div
          role="progressbar"
          aria-label="Passos concluídos da trilha"
          aria-valuemin={0}
          aria-valuemax={disponiveis}
          aria-valuenow={Math.min(concluidos, disponiveis)}
          aria-valuetext={t.leitorDeTela}
          className="h-3 w-full overflow-hidden rounded-full border border-slate-500 bg-slate-100"
        >
          <div className="h-full bg-blue-900" style={{ width: `${t.percentual}%` }} />
        </div>
      )}
      <p className="text-sm text-slate-700" data-testid="passos-disponiveis">
        {t.passos}
      </p>
      {comAcolhimento && t.acolhimento && <p className="text-base text-slate-900">{t.acolhimento}</p>}
    </section>
  );
}
