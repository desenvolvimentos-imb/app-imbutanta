// O progresso na trilha (feature 019, RF-013, RF-017, RF-034): "3 de 6 passos concluídos", a barra com texto equivalente para leitor de tela e,
// quando todos os passos disponíveis estão concluídos, "Trilha concluída" com mensagem acolhedora. O número e o texto aparecem SEMPRE (a barra é só reforço,
// nunca só cor). Componente de servidor: recebe os números já lidos.
import { classesCartao } from "@/components/base/Cartao";
import { BarraDeProgresso } from "@/components/base/BarraDeProgresso";
import { Icone } from "@/components/base/Icone";
import { textoTrilha } from "@/lib/trilhas/texto";

export function ProgressoTrilha({ disponiveis, concluidos, titulo = "Seu progresso na trilha", comAcolhimento = true }: { disponiveis: number; concluidos: number; titulo?: string; comAcolhimento?: boolean }) {
  const t = textoTrilha({ disponiveis, concluidos });
  return (
    <section aria-labelledby="titulo-progresso-trilha" className={`${classesCartao("padrao")} flex flex-col gap-2.5 sm:p-5`} data-testid="progresso-trilha">
      <h2 id="titulo-progresso-trilha" className="flex items-center gap-1.5 text-[17px] text-tinta">
        {t.titulo ? (
          <>
            <Icone nome="confirmar" tamanho={20} className="text-sucesso-texto" />
            {t.titulo}
          </>
        ) : (
          titulo
        )}
      </h2>
      <p className="font-titulo text-[22px] font-extrabold leading-7 text-marca" data-testid="progresso-trilha-texto">
        {t.resumo}
      </p>
      {t.situacao !== "sem_passos" && (
        <BarraDeProgresso
          valor={concluidos}
          total={disponiveis}
          rotulo="Passos concluídos da trilha"
          textoDoValor={t.leitorDeTela}
          mostrarTexto={false}
        />
      )}
      <p className="text-sm text-tinta-suave" data-testid="passos-disponiveis">
        {t.passos}
      </p>
      {comAcolhimento && t.acolhimento && <p className="text-base text-tinta">{t.acolhimento}</p>}
    </section>
  );
}
