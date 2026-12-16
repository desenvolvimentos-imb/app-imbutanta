import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DetalheDaAtividade } from "@/components/historico/DetalheDaAtividade";
import { classesBotao } from "@/components/estilos-botao";
import { exigirAcesso } from "@/lib/auth/sessao";
import { decide } from "@/lib/navegacao/definicao";
import { detalheDoHistorico, ErroSemAcessoHistorico } from "@/lib/historico/consultas";
import { MensagemErro } from "@/components/MensagemErro";
import type { LinhaDoHistorico } from "@/lib/historico/tipos";

export const metadata: Metadata = { title: "Detalhe da atividade" };

// Fora do alcance e inexistente respondem igual (404): o banco usa o mesmo erro para os dois (RF-018).
export default async function PaginaDetalheDoHistorico({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await exigirAcesso("/historico");
  if (!decide({ papel: perfil.papel, lidera: perfil.lidera })) notFound();
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();

  let linha: LinhaDoHistorico | null = null;
  let falhou = false;
  try {
    linha = await detalheDoHistorico(Number(id));
  } catch (e) {
    if (e instanceof ErroSemAcessoHistorico) notFound();
    falhou = true;
  }
  return (
    <>
      <h1 className="text-[28px] leading-tight">Detalhe da atividade</h1>
      <MensagemErro texto={falhou ? "Não foi possível carregar esta atividade agora." : undefined} />
      {linha && <DetalheDaAtividade linha={linha} />}
      <div>
        <Link href="/historico" className={classesBotao("link")}>Voltar ao histórico</Link>
      </div>
    </>
  );
}
