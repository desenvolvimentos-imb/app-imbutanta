import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListaConferencia } from "@/components/ListaConferencia";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MensagemErro } from "@/components/MensagemErro";
import { SeloVersaoRegras } from "@/components/SeloVersaoRegras";
import { exigirAcesso } from "@/lib/auth/sessao";
import { ErroDadosLouvor, lerDadosLouvor, ministerioTemGeracao } from "@/lib/louvor/dados";
import { montarConferencia } from "@/lib/louvor/conferencia";
import { primeiroDiaDoMes, rotuloDoMes } from "@/lib/louvor/mes";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Conferência do mês" };

const hojeEmSaoPaulo = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

// Conferência do mês, SEMPRE a partir das escalas atuais (rascunhos e publicadas). `mes` vem como AAAA-MM.
export default async function PaginaConferencia({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mes?: string }>;
}) {
  const { id } = await params;
  const { mes: mesPedido } = await searchParams;
  await exigirAcesso(`/ministerios/${id}/louvor/conferencia`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ministerioTemGeracao(ministerio.id))) notFound();

  const mes = /^\d{4}-\d{2}$/.test(mesPedido ?? "") ? `${mesPedido}-01` : primeiroDiaDoMes(hojeEmSaoPaulo());
  let conferencia = null;
  let versaoRegras: { numero: number; publicadaEm: string } | null = null;
  let erro = "";
  try {
    const retrato = await lerDadosLouvor(ministerio.id, mes);
    if (!retrato) notFound();
    conferencia = montarConferencia(retrato.dados);
    versaoRegras = { numero: retrato.versaoRegras.numero, publicadaEm: retrato.versaoRegras.publicadaEm };
  } catch (e) {
    if (e instanceof ErroDadosLouvor) erro = e.message;
    else throw e;
  }

  return (
    <>
      <h1 className="text-[28px] leading-tight">Conferência do mês</h1>
      <form method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="mes" className={CLASSES_ROTULO}>Mês</label>
          <input id="mes" name="mes" type="month" defaultValue={mes.slice(0, 7)} className={`${CLASSES_CAMPO} sm:w-auto`} />
        </div>
        <button type="submit" className={`${classesBotao("secundario")} sm:w-auto sm:px-8`}>Ver o mês</button>
      </form>
      <h2 className="text-xl">{rotuloDoMes(mes)}</h2>
      {versaoRegras && <SeloVersaoRegras numero={versaoRegras.numero} publicadaEm={versaoRegras.publicadaEm} />}
      {erro ? <MensagemErro texto={erro} />
        : conferencia && <ListaConferencia conferencia={conferencia} rotuloDoMes={rotuloDoMes(mes)} />}
    </>
  );
}
