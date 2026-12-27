import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { MensagemErro } from "@/components/MensagemErro";
import { classesBotao } from "@/components/estilos-botao";
import { FiltrosDoHistorico } from "@/components/historico/FiltrosDoHistorico";
import { ListaDoHistorico } from "@/components/historico/TabelaDoHistorico";
import { exigirAcesso } from "@/lib/auth/sessao";
import { decide } from "@/lib/navegacao/definicao";
import { ErroSemAcessoHistorico, inicioDoHistorico, listarHistorico, opcoesDoHistorico } from "@/lib/historico/consultas";
import { contarFiltros, lerCursor, lerFiltro, paraBusca, periodoDosUltimosDias, temFiltro } from "@/lib/historico/filtro";
import type { InicioDoHistorico, OpcoesDoHistorico, PaginaDoHistorico } from "@/lib/historico/tipos";

export const metadata: Metadata = { title: "Histórico de atividades" };

// Histórico de atividades (feature 029). Quem não é administrador nem líder vê a mesma resposta de uma página que não existe. A barreira de verdade é do banco:
// cada função `historico_*` confere quem chama e restringe ao alcance da pessoa (líder: só os ministérios que lidera).
export default async function PaginaHistorico({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const perfil = await exigirAcesso("/historico");
  if (!decide({ papel: perfil.papel, lidera: perfil.lidera })) notFound();
  const parametros = await searchParams;
  const filtro = lerFiltro(parametros);
  const cursor = lerCursor(parametros);

  let pagina: PaginaDoHistorico | null = null;
  let inicio: InicioDoHistorico | null = null;
  let opcoes: OpcoesDoHistorico | null = null;
  try {
    [pagina, inicio, opcoes] = await Promise.all([listarHistorico(filtro, cursor), inicioDoHistorico(), opcoesDoHistorico()]);
  } catch (e) {
    if (e instanceof ErroSemAcessoHistorico) notFound();
  }
  const administrador = perfil.papel === "administrador";
  const desde = inicio?.desde ? new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date(inicio.desde)) : null;

  return (
    <>
      <h1 className="text-[28px] leading-tight">Histórico de atividades</h1>
      {!pagina || !opcoes ? (
        <MensagemErro texto="Não foi possível carregar o histórico agora. Tente de novo em instantes." />
      ) : (
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[18rem_1fr] lg:items-start lg:gap-8">
          <FiltrosDoHistorico filtro={filtro} opcoes={opcoes} ativos={contarFiltros(filtro)} />
          <div className="flex min-w-0 flex-col gap-5">
            <nav aria-label="Período" className="flex flex-wrap gap-2">
              {[7, 30, 90].map((d) => (
                <Link key={d} href={`/historico${paraBusca({ ...filtro, ...periodoDosUltimosDias(d) })}`} className="inline-flex min-h-11 items-center justify-center whitespace-pre rounded-controle border-2 max-lg:flex-1 border-borda-controle bg-superficie px-3.5 text-[15px] font-semibold text-tinta hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">
                  {/* No celular só "7 dias", para os três caberem numa linha; o leitor de tela ouve o nome completo. */}
                  <span className="max-lg:sr-only">Últimos </span>
                  {d} dias
                </Link>
              ))}
            </nav>
            {(filtro.item_id || filtro.item_tipo) && (
              <p className="flex flex-wrap items-center gap-2 rounded-cartao border border-borda bg-superficie p-3 text-base" data-testid="filtro-de-item">
                Mostrando só as atividades de um item.
                <Link href={`/historico${paraBusca({ ...filtro, item_tipo: undefined, item_id: undefined })}`} className={classesBotao("link")}>
                  Ver todas as atividades
                </Link>
              </p>
            )}
            {pagina.linhas.length === 0 ? (
              <EstadoVazio
                icone="informacao"
                titulo={temFiltro(filtro) ? "Nenhuma atividade encontrada" : "Ainda não há atividades"}
                texto={temFiltro(filtro) ? "Nenhuma atividade combina com esses filtros. Tente mudar ou limpar os filtros." : "As atividades aparecem aqui assim que acontecerem."}
              />
            ) : (
              <ListaDoHistorico linhas={pagina.linhas} />
            )}
            {pagina.proximo && (
              <div>
                <Link href={`/historico${paraBusca(filtro, pagina.proximo)}`} className={classesBotao("secundario")}>
                  Ver atividades mais antigas
                </Link>
              </div>
            )}
            {cursor && (
              <div>
                <Link href={`/historico${paraBusca(filtro)}`} className={classesBotao("link")}>
                  Voltar às mais recentes
                </Link>
              </div>
            )}
            {administrador && (
              <div>
                <a href={`/historico/planilha${paraBusca(filtro)}`} className={`${classesBotao("secundario")} sm:!w-auto sm:px-8`} download>
                  Baixar planilha (CSV)
                </a>
              </div>
            )}
          </div>
        </div>
      )}
      {/* O período coberto fica no fim: quem chega quer ver as atividades. */}
      <p className="max-w-prose text-base text-tinta-suave" data-testid="periodo-coberto">
        {desde ? `Histórico desde ${desde}. ` : ""}
        Os registros ficam guardados por {inicio?.meses_guarda ?? 24} meses; depois disso são apagados automaticamente.
      </p>
    </>
  );
}
