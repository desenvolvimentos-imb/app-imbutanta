// O resumo de progresso (feature 017, RF-009 a RF-013): "X de Y concluídos", a barra com texto equivalente para leitor de tela, a nota
// sobre estudos novos e, no início, o atalho "Continuar". O número e o texto aparecem SEMPRE (a barra é só reforço, nunca só cor).
// Componente de servidor: recebe os números já lidos (uma chamada só). Visual da 021: cartão com rótulo em maiúsculas e número grande.
import Link from "next/link";
import { BarraDeProgresso } from "@/components/base/BarraDeProgresso";
import { classesCartao } from "@/components/base/Cartao";
import { classesBotao } from "@/components/estilos-botao";
import { textoProgresso } from "@/lib/progresso/texto";

export function ResumoProgresso({
  total,
  concluidos,
  continuar = null,
  linkMeuProgresso = false,
  titulo = "Seu progresso nos estudos",
  comNota = true,
  discreto = false,
  variante = "padrao",
}: {
  total: number;
  concluidos: number;
  /** O estudo não concluído mais recente que a pessoa pode ler ("Continuar"). */
  continuar?: { id: string; titulo: string } | null;
  /** Mostra o link para a tela "Meu progresso" (não repete na própria tela). */
  linkMeuProgresso?: boolean;
  titulo?: string;
  comNota?: boolean;
  /** No Início: "Continuar" e "Meu progresso" como links (o botão cheio da tela é o do destaque). */
  discreto?: boolean;
  variante?: "padrao" | "destaque";
}) {
  const t = textoProgresso({ total, concluidos });
  const destaque = variante === "destaque";
  const barra =
    t.situacao !== "sem_estudos" &&
    (destaque ? (
      // Sobre o fundo de marca a barra é branca (trilho translúcido): o texto "X de Y" acima diz o mesmo, em palavras.
      <div
        role="progressbar"
        aria-label="Estudos concluídos"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(concluidos, total)}
        aria-valuetext={t.leitorDeTela}
        className="h-2 w-full overflow-hidden rounded-full bg-na-marca/25"
      >
        <div className="h-full rounded-full bg-na-marca" style={{ width: `${t.percentual}%` }} />
      </div>
    ) : (
      <BarraDeProgresso
        valor={concluidos}
        total={total}
        rotulo="Estudos concluídos"
        textoDoValor={t.leitorDeTela}
        mostrarTexto={false}
      />
    ));
  return (
    <section aria-labelledby="titulo-resumo-progresso" className={`${classesCartao(destaque ? "destaque" : "padrao")} flex flex-col gap-3`} data-testid="resumo-progresso">
      <h2 id="titulo-resumo-progresso" className={`text-xs font-bold uppercase tracking-[0.08em] ${destaque ? "text-sobre-marca-rotulo" : "text-tinta-suave"}`}>
        {titulo}
      </h2>
      <p className={`font-titulo text-[22px] font-extrabold leading-7 ${destaque ? "text-na-marca" : "text-tinta"}`} data-testid="resumo-progresso-texto">
        {t.resumo}
      </p>
      {barra}
      {t.acolhimento && !discreto && <p className={`text-base ${destaque ? "text-sobre-marca" : "text-tinta"}`}>{t.acolhimento}</p>}
      {comNota && <p className={`text-sm ${destaque ? "text-sobre-marca" : "text-tinta-suave"}`}>{t.nota}</p>}
      {(continuar || linkMeuProgresso) && (
        <div className={discreto ? "flex flex-col items-start gap-1" : "flex flex-col gap-2 sm:flex-row sm:flex-wrap"}>
          {continuar && (
            <Link href={`/estudos/${continuar.id}`} className={discreto ? `${classesBotao("link")} inline-flex items-center !justify-start text-left` : `${classesBotao(destaque ? "sobreMarca" : "primario")} sm:w-auto`} data-testid="continuar-estudo">
              <span className="break-words">Continuar: {continuar.titulo}</span>
            </Link>
          )}
          {linkMeuProgresso && (
            <Link href="/estudos/meu-progresso" className={discreto ? `${classesBotao("link")} inline-flex items-center` : `${classesBotao(destaque ? "contornoSobreMarca" : "secundario")} sm:w-auto`}>
              Meu progresso
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
