// Cartão "Instalação do app" de Relatórios (feature 025, RF-024): só administrador. Totais dos últimos 30 dias, por sistema e navegador, para saber onde as pessoas
// travam. São contadores anônimos: não há lista de quem instalou. Fica fora da planilha e da impressão.
import { classesCartao } from "@/components/base/Cartao";
import { MensagemErro } from "@/components/MensagemErro";
import { EnvelopeDeTabela } from "@/components/padroes/EnvelopeDeTabela";
import { NOME_NAVEGADOR, NOME_SISTEMA } from "@/lib/instalacao/eventos";
import { lerTotaisDeInstalacao, type TotaisDeInstalacao } from "@/lib/instalacao/consulta";

type Grupo = { nome: string; guias: number; instalacoes: number };

export async function CartaoInstalacaoApp() {
  let totais: TotaisDeInstalacao | null = null;
  try {
    totais = await lerTotaisDeInstalacao();
  } catch {
    totais = null;
  }
  const grupos = new Map<string, { guias: number; instalacoes: number }>();
  for (const l of totais?.linhas ?? []) {
    const chave = `${NOME_SISTEMA[l.sistema]} · ${NOME_NAVEGADOR[l.navegador]}`;
    const g = grupos.get(chave) ?? { guias: 0, instalacoes: 0 };
    if (l.evento === "guia_visto") g.guias += l.total;
    else g.instalacoes += l.total;
    grupos.set(chave, g);
  }

  return (
    <section aria-labelledby="titulo-instalacao-app" className={`${classesCartao()} flex flex-col gap-3 md:order-last print:hidden`} data-testid="cartao-instalacao-app">
      <h2 id="titulo-instalacao-app" className="text-[20px] leading-snug">
        Instalação do app
      </h2>
      <p className="text-[15px] text-tinta-suave">Últimos 30 dias. São contadores anônimos: não mostram quem instalou, só em que aparelho e navegador as pessoas viram o guia ou instalaram.</p>
      {totais === null ? (
        <MensagemErro texto="Não foi possível carregar estes números agora. Tente de novo em instantes." />
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-controle bg-fundo p-3">
              <dt className="text-[15px] text-tinta-suave">Guias vistos</dt>
              <dd className="text-[28px] font-extrabold leading-tight">{totais.guiasVistos}</dd>
            </div>
            <div className="rounded-controle bg-fundo p-3">
              <dt className="text-[15px] text-tinta-suave">Instalações confirmadas</dt>
              <dd className="text-[28px] font-extrabold leading-tight">{totais.instalacoes}</dd>
            </div>
          </dl>
          {grupos.size === 0 ? (
            <p className="text-base text-tinta-suave">Ainda não há números neste período.</p>
          ) : (
            <EnvelopeDeTabela
              titulo="Guias vistos e instalações por sistema e navegador"
              idDoTitulo="titulo-instalacao-tabela"
              legenda="Guias vistos e instalações confirmadas por sistema e navegador"
              nivel={3}
              tituloSoNoComputador
              classeDoTitulo="text-[17px] font-bold leading-snug"
              colunas={[
                { id: "nome", rotulo: "Sistema e navegador", celula: (g: Grupo) => g.nome },
                { id: "guias", rotulo: "Guias vistos", numerica: true, celula: (g: Grupo) => g.guias },
                { id: "instalacoes", rotulo: "Instalações", numerica: true, celula: (g: Grupo) => g.instalacoes },
              ]}
              linhas={[...grupos.entries()].map(([nome, g]) => ({ nome, ...g }))}
              chave={(g: Grupo) => g.nome}
              celular={
                <table className="w-full text-left text-base md:hidden">
                  <caption className="sr-only">Guias vistos e instalações confirmadas por sistema e navegador</caption>
                  <thead>
                    <tr className="border-b border-borda text-[15px] text-tinta-suave">
                      <th scope="col" className="py-2 pr-2 font-bold">Sistema e navegador</th>
                      <th scope="col" className="px-2 py-2 text-right font-bold">Guias vistos</th>
                      <th scope="col" className="py-2 pl-2 text-right font-bold">Instalações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...grupos.entries()].map(([nome, g]) => (
                      <tr key={nome} className="border-b border-borda last:border-0">
                        <th scope="row" className="py-2 pr-2 font-normal">{nome}</th>
                        <td className="px-2 py-2 text-right">{g.guias}</td>
                        <td className="py-2 pl-2 text-right">{g.instalacoes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />
          )}
        </>
      )}
    </section>
  );
}
