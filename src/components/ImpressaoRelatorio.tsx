// A versão para imprimir ou salvar em PDF (feature 020, RF-025): só números agregados. NÃO tem o equilíbrio das escalas nem nomes de pessoas (este arquivo nem o
// importa; um teste confere). Componente de servidor: usa as mesmas seções da tela, então os números são os mesmos.
import { BotaoImprimir } from "@/components/BotaoImprimir";
import { TabelaEmpilhavel } from "@/components/TabelaEmpilhavel";
import { SecaoDisponibilidade, SecaoEscalas, SecaoEstudos, SecaoPendencias, SecaoPessoas } from "@/components/SecoesRelatorio";
import type { RelatorioSemNomes } from "@/lib/relatorios/consultas";
import { formatarData } from "@/lib/relatorios/periodo";
import { TEXTOS } from "@/lib/relatorios/texto";
import { COLUNAS_VISAO_GERAL, linhasDaVisaoGeral, ordenarVisaoGeral } from "@/lib/relatorios/visao-geral";

export function ImpressaoRelatorio({ dados, ministerioId }: { dados: RelatorioSemNomes; ministerioId: string | null }) {
  return (
    <div className="mx-auto flex w-full max-w-none flex-col gap-6 p-4 print:p-0">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Relatório para a liderança</h1>
        <p className="text-lg">
          {dados.escopoNome} · {formatarData(dados.de)} a {formatarData(dados.ate)}
        </p>
        <BotaoImprimir />
      </header>

      {dados.visaoGeral && (
        <section aria-labelledby="titulo-visao-geral-impressa" className="flex flex-col gap-3">
          <h2 id="titulo-visao-geral-impressa" className="text-xl font-semibold">
            Visão geral dos ministérios
          </h2>
          <p className="text-base">{TEXTOS.alertaComparacao}</p>
          <TabelaEmpilhavel
            legenda="Ministérios e seus principais números"
            colunas={COLUNAS_VISAO_GERAL}
            linhas={linhasDaVisaoGeral(ordenarVisaoGeral(dados.visaoGeral, "alfabetica"))}
            vazio="Nada neste período: não há ministérios ativos."
          />
        </section>
      )}

      {dados.resumo && ministerioId && (
        <>
          <SecaoEscalas resumo={dados.resumo} de={dados.de} ate={dados.ate} />
          <SecaoPessoas resumo={dados.resumo} />
          <SecaoPendencias pendencias={dados.pendencias} comLinks={false} />
          <SecaoDisponibilidade consultas={dados.disponibilidade} ministerioId={ministerioId} comLinks={false} />
          {dados.estudos && <SecaoEstudos estudos={dados.estudos} />}
        </>
      )}
    </div>
  );
}
