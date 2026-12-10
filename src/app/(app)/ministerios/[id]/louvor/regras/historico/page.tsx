import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MensagemInfo } from "@/components/MensagemErro";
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
      <h1 className="text-[28px] leading-tight">Histórico das regras</h1>
      {/^\d+$/.test(publicada ?? "") && (
        <MensagemInfo texto={`Versão ${publicada} publicada. A geração e a conferência já usam as novas regras.`} />
      )}
      <p className="text-base text-tinta-suave">Toque numa versão para ver o que mudou em relação à anterior e, se quiser, restaurá-la.</p>
      <ListaVersoes versoes={versoes} base={base} />
    </>
  );
}
