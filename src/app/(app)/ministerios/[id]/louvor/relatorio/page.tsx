import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TabelaRelatorio } from "@/components/TabelaRelatorio";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro } from "@/components/MensagemErro";
import { exigirAcesso } from "@/lib/auth/sessao";
import { ErroDadosLouvor, lerDadosLouvor, ministerioTemGeracao } from "@/lib/louvor/dados";
import { primeiroDiaDoMes, rotuloDoMes } from "@/lib/louvor/mes";
import { montarRelatorio } from "@/lib/louvor/relatorio";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Relatório de participações" };

const hojeEmSaoPaulo = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

// Relatório do mês, calculado das escalas ATUAIS (refletindo as edições). `mes` vem como AAAA-MM.
export default async function PaginaRelatorio({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mes?: string }>;
}) {
  const { id } = await params;
  const { mes: mesPedido } = await searchParams;
  await exigirAcesso(`/ministerios/${id}/louvor/relatorio`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ministerioTemGeracao(ministerio.id))) notFound();

  const mes = /^\d{4}-\d{2}$/.test(mesPedido ?? "") ? `${mesPedido}-01` : primeiroDiaDoMes(hojeEmSaoPaulo());
  let linhas = null;
  let erro = "";
  try {
    const retrato = await lerDadosLouvor(ministerio.id, mes);
    if (!retrato) notFound();
    linhas = montarRelatorio(retrato.dados);
  } catch (e) {
    if (e instanceof ErroDadosLouvor) erro = e.message;
    else throw e;
  }

  return (
    <>
      <h1 className="text-[28px] leading-tight">Relatório de participações</h1>
      <form method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="mes" className={CLASSES_ROTULO}>Mês</label>
          <input id="mes" name="mes" type="month" defaultValue={mes.slice(0, 7)} className={`${CLASSES_CAMPO} sm:w-auto`} />
        </div>
        <button type="submit" className={`${classesBotao("secundario")} sm:w-auto sm:px-8`}>Ver o mês</button>
      </form>
      <h2 className="text-xl">{rotuloDoMes(mes)}</h2>
      <p className="text-base text-tinta-suave">Calculado das escalas atuais do mês (rascunhos e publicadas), inclusive as edições do líder.</p>
      {erro ? <MensagemErro texto={erro} /> : linhas && <TabelaRelatorio linhas={linhas} />}
    </>
  );
}
