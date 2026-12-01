import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListaConferencia } from "@/components/ListaConferencia";
import { classesBotao } from "@/components/estilos-botao";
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
      <Link href={`/ministerios/${ministerio.id}/louvor`} className="text-base font-medium text-blue-900 underline">
        ← Escalas automáticas
      </Link>
      <h1 className="text-2xl font-bold">Conferência do mês</h1>
      <form method="get" className="flex flex-col gap-2">
        <label htmlFor="mes" className="text-base font-medium">Mês</label>
        <input id="mes" name="mes" type="month" defaultValue={mes.slice(0, 7)} className="min-h-12 rounded-lg border border-slate-500 px-3 text-base" />
        <button type="submit" className={classesBotao("secundario")}>Ver o mês</button>
      </form>
      <h2 className="text-xl font-semibold">{rotuloDoMes(mes)}</h2>
      {versaoRegras && <SeloVersaoRegras numero={versaoRegras.numero} publicadaEm={versaoRegras.publicadaEm} />}
      {erro ? <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-900">{erro}</p>
        : conferencia && <ListaConferencia conferencia={conferencia} rotuloDoMes={rotuloDoMes(mes)} />}
    </>
  );
}
