import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListaVersoes } from "@/components/ListaVersoes";
import { lerHistoricoRegras } from "@/lib/louvor/dados";
import { carregarRegras } from "../acesso";

export const metadata: Metadata = { title: "Histórico das regras do Louvor" };

// Histórico (006): as versões publicadas, da mais recente para a mais antiga. Nenhuma versão é apagada.
export default async function PaginaHistoricoRegras({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ publicada?: string }> }) {
  const { id } = await params;
  const { publicada } = await searchParams;
  const { ministerio } = await carregarRegras(id, `/ministerios/${id}/louvor/regras/historico`);
  const versoes = await lerHistoricoRegras(ministerio.id);
  if (!versoes) notFound();
  const base = `/ministerios/${ministerio.id}/louvor/regras`;

  return (
    <>
      <Link href={base} className="text-base font-medium text-blue-900 underline">← Regras do Louvor</Link>
      <h1 className="text-2xl font-bold">Histórico das regras</h1>
      {/^\d+$/.test(publicada ?? "") && (
        <p role="status" className="rounded-lg border border-green-900 bg-green-50 p-3 text-base text-green-950">
          <span aria-hidden="true">✓ </span>Versão {publicada} publicada. A geração e a conferência já usam as novas regras.
        </p>
      )}
      <p className="text-base text-slate-800">Toque numa versão para ver o que mudou em relação à anterior e, se quiser, restaurá-la.</p>
      <ListaVersoes versoes={versoes} base={base} />
    </>
  );
}
