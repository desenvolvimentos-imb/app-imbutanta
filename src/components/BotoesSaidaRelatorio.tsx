// "Baixar planilha" e "Imprimir / salvar em PDF" (feature 020, RF-025). São links para as rotas do servidor com o MESMO escopo e período da tela; o arquivo e a versão
// impressa têm só números agregados, sem nomes e sem o equilíbrio das escalas.
import { classesBotao } from "@/components/estilos-botao";

// No computador largo (xl) os dois botões ficam lado a lado, só do tamanho do texto, para caberem na linha dos filtros (028).
const GRUPO = "grid grid-cols-1 gap-3 sm:grid-cols-2 md:w-[36rem] xl:flex xl:w-auto xl:shrink-0";
const BOTAO = `${classesBotao("secundario")} xl:w-auto xl:whitespace-nowrap`;

export function BotoesSaidaRelatorio({ consulta, desabilitado }: { consulta: string; desabilitado: boolean }) {
  if (desabilitado) {
    return (
      <div className={GRUPO}>
        <span aria-disabled="true" className={`${BOTAO} opacity-60`}>
          Baixar planilha
        </span>
        <span aria-disabled="true" className={`${BOTAO} opacity-60`}>
          Imprimir / salvar em PDF
        </span>
      </div>
    );
  }
  return (
    <div className={GRUPO}>
      <a href={`/relatorios/planilha?${consulta}`} download className={BOTAO}>
        Baixar planilha
      </a>
      <a href={`/relatorios/imprimir?${consulta}`} target="_blank" rel="noopener" className={BOTAO}>
        Imprimir / salvar em PDF
      </a>
    </div>
  );
}
