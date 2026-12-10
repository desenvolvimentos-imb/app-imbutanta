import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
import { MensagemInfo } from "@/components/MensagemErro";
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
      <h1 className="text-[28px] leading-tight">Limitações da geração</h1>
      {!geracao ? (
        <EstadoVazio
          icone="relogio"
          titulo="Nenhuma geração feita ainda."
          acao={ministerio.ativo ? <Link href={`/ministerios/${ministerio.id}/louvor/gerar`} className={classesBotao("primario")}>Gerar escalas</Link> : undefined}
        />
      ) : (
        <>
          <MensagemInfo
            texto={`Gerada em ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(geracao.gerada_em))}${geracao.gerada_por_nome ? ` por ${geracao.gerada_por_nome}` : ""} (${rotuloDoMes(geracao.mes)}). Fica aqui até a próxima geração.`}
          />
          {geracao.versao_regras && <SeloVersaoRegras numero={geracao.versao_regras.numero} publicadaEm={geracao.versao_regras.publicada_em} />}
          <TabelaLimitacoes limitacoes={geracao.limitacoes} />
        </>
      )}
    </>
  );
}
