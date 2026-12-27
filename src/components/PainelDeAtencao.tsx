// "Precisa de você", na tela inicial: só o que espera ação da pessoa, cada linha levando direto à tela da ação. As linhas vêm de
// `linhasDoPainel` (fonte única, src/lib/navegacao): o texto e o endereço de cada uma NÃO mudam, só a forma (021, RF-016): um
// círculo com a quantidade, o texto e a seta. Sem pendências, uma linha "Tudo em dia" (`role="status"`), sem cartão; se não foi possível ler as
// contagens, um aviso curto em âmbar, sem erro técnico.
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { Icone } from "@/components/base/Icone";
import type { Contexto, Pendencias } from "@/lib/navegacao/definicao";
import { linhasDosLembretes, type LembreteDeCulto } from "@/lib/cultos/lembretes";
import { linhasDoPainel } from "@/lib/navegacao/painel";

/** "2 escalas esperando sua resposta" → quantidade 2 e "escalas esperando sua resposta". Linha sem número (a consulta) fica sem quantidade. */
function separarQuantidade(texto: string): { quantidade: string | null; resto: string } {
  const m = /^(\d+) (.+)$/.exec(texto);
  return m ? { quantidade: m[1], resto: m[2] } : { quantidade: null, resto: texto };
}

export function PainelDeAtencao({ pendencias, contexto, cultos = [] }: { pendencias: Pendencias | null; contexto: Contexto; /** O que falta nos cultos da semana e cabe à pessoa (035). */ cultos?: LembreteDeCulto[] }) {
  const painel = linhasDoPainel(pendencias, contexto, linhasDosLembretes(cultos));
  const comLinhas = painel.estado === "linhas";
  return (
    <section aria-labelledby="titulo-atencao" className={painel.estado === "vazio" ? "flex flex-col px-1" : `${classesCartao("padrao")} flex flex-col gap-1 p-5!`}>
      <h2 id="titulo-atencao" className={comLinhas ? "font-titulo text-xl font-extrabold text-tinta" : "sr-only"}>
        Precisa de você
      </h2>
      {painel.estado === "linhas" ? (
        <ul className="flex flex-col">
          {painel.linhas.map((l, i) => {
            const { quantidade, resto } = separarQuantidade(l.texto);
            return (
              <li key={l.chave} className={i > 0 ? "border-t border-linha-suave" : undefined}>
                <Link
                  href={l.href}
                  // O nome do link é o próprio texto visível (número + frase): sem `aria-label`, para o nome conter o que se vê (WCAG 2.5.3).
                  className="-mx-2 flex min-h-16 items-center gap-3.5 rounded-controle px-2 py-2 text-base font-semibold text-tinta hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-atencao-fundo font-titulo text-base font-extrabold text-atencao-texto">
                    {quantidade ?? <Icone nome="calendario" tamanho={20} />}
                  </span>
                  <span className="min-w-0 flex-1 first-letter:uppercase">{resto}</span>
                  <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : painel.estado === "vazio" ? (
        <p role="status" className="flex items-center gap-2 text-[15px]">
          <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sucesso-fundo text-sucesso-texto">
            <Icone nome="confirmar" tamanho={20} className="size-4" />
          </span>
          <span className="flex flex-wrap gap-x-2">
            <span className="font-extrabold text-tinta">Tudo em dia</span>
            <span className="text-tinta-suave">{painel.mensagem}</span>
          </span>
        </p>
      ) : (
        <p role="status" className="flex items-center gap-3.5">
          <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-atencao-fundo text-atencao-texto">
            <Icone nome="alerta" tamanho={24} />
          </span>
          <span className="text-[15px] font-semibold text-tinta">{painel.mensagem}</span>
        </p>
      )}
    </section>
  );
}
