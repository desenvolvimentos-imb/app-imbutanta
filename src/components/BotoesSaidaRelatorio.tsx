// "Baixar planilha" e "Imprimir / salvar em PDF" (feature 020, RF-025). São links para as rotas do servidor com o MESMO escopo e período da tela; o arquivo e a versão
// impressa têm só números agregados, sem nomes e sem o equilíbrio das escalas.
import { classesBotao } from "@/components/estilos-botao";

export function BotoesSaidaRelatorio({ consulta, desabilitado }: { consulta: string; desabilitado: boolean }) {
  if (desabilitado) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:w-[36rem]">
        <span aria-disabled="true" className={`${classesBotao("secundario")} opacity-60`}>
          Baixar planilha
        </span>
        <span aria-disabled="true" className={`${classesBotao("secundario")} opacity-60`}>
          Imprimir / salvar em PDF
        </span>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:w-[36rem]">
      <a href={`/relatorios/planilha?${consulta}`} download className={classesBotao("secundario")}>
        Baixar planilha
      </a>
      <a href={`/relatorios/imprimir?${consulta}`} target="_blank" rel="noopener" className={classesBotao("secundario")}>
        Imprimir / salvar em PDF
      </a>
    </div>
  );
}
