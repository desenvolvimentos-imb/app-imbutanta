import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SeloVersaoRegras } from "@/components/SeloVersaoRegras";
import { TabelaLimitacoes } from "@/components/TabelaLimitacoes";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerUltimaGeracao, ministerioTemGeracao } from "@/lib/louvor/dados";
import { rotuloDoMes } from "@/lib/louvor/mes";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Limitações da geração" };

// Limitações da ÚLTIMA geração (ficam até a próxima). Mostram o resultado da geração: não são
// recalculadas depois de edições; a situação atual está no relatório e na conferência.
export default async function PaginaLimitacoes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirAcesso(`/ministerios/${id}/louvor/limitacoes`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ministerioTemGeracao(ministerio.id))) notFound();
  const geracao = await lerUltimaGeracao(ministerio.id);

  return (
    <>
      <Link href={`/ministerios/${ministerio.id}/louvor`} className="text-base font-medium text-blue-900 underline">
        ← Escalas automáticas
      </Link>
      <h1 className="text-2xl font-bold">Limitações da geração</h1>
      {!geracao ? (
        <p role="status" className="rounded-lg bg-slate-100 p-4 text-lg">Nenhuma geração feita ainda.</p>
      ) : (
        <>
          <p role="status" className="rounded-lg border border-blue-900 bg-blue-50 p-3 text-base text-blue-950">
            Gerada em{" "}
            {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(geracao.gerada_em))}
            {geracao.gerada_por_nome ? ` por ${geracao.gerada_por_nome}` : ""} ({rotuloDoMes(geracao.mes)}). Fica aqui até a próxima geração.
          </p>
          {geracao.versao_regras && <SeloVersaoRegras numero={geracao.versao_regras.numero} publicadaEm={geracao.versao_regras.publicada_em} />}
          <TabelaLimitacoes limitacoes={geracao.limitacoes} />
        </>
      )}
    </>
  );
}
