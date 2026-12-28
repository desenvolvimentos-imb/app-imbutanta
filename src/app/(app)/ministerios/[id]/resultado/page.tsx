import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MensagemAtencao } from "@/components/MensagemErro";
import { SeloSituacaoMes } from "@/components/SeloSituacaoMes";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Segmentado } from "@/components/base/Segmentado";
import { ConferenciaDoMes, LimitacoesDaGeracao, mesDoPedido, RelatorioDoMes } from "@/components/resultado/VisoesDoResultado";
import { exigirAcesso } from "@/lib/auth/sessao";
import { ehGestorDoMinisterio } from "@/lib/escalas/gestao";
import { listarDadosApoio, ministerioTemGeracao } from "@/lib/louvor/dados";
import { idsSemSexoNaComposicao, textoSemSexo } from "@/lib/louvor/sem-sexo";
import { lerSituacaoDoMes } from "@/lib/louvor/situacao-mes";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Resultado do mês" };

const VISOES = [
  { id: "conferencia", rotulo: "Conferência" },
  { id: "relatorio", rotulo: "Relatório" },
  { id: "limitacoes", rotulo: "Limitações" },
] as const;

// Resultado do mês (027): conferência, relatório de participações e limitações da última geração numa só tela, trocando por `?visao=`.
// Só quem gere o ministério e só de ministério com geração; os demais recebem "não encontrado". O banco confere de novo.
export default async function PaginaResultado({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ visao?: string; mes?: string }> }) {
  const { id } = await params;
  const { visao: visaoPedida, mes: mesPedido } = await searchParams;
  const perfil = await exigirAcesso(`/ministerios/${id}/resultado`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ehGestorDoMinisterio(perfil, ministerio.id)) || !(await ministerioTemGeracao(ministerio.id))) notFound();

  const visao = VISOES.find((v) => v.id === visaoPedida)?.id ?? "conferencia";
  const mes = mesDoPedido(mesPedido);
  const [situacao, apoio] = await Promise.all([lerSituacaoDoMes(ministerio.id, mes), listarDadosApoio(ministerio.id)]);
  const semSexo = apoio ? idsSemSexoNaComposicao(apoio.participantes).length : 0;
  const base = `/ministerios/${ministerio.id}/resultado`;
  // Trocar de visão mantém o mês que está aberto.
  const noMes = mesPedido ? `&mes=${mes.slice(0, 7)}` : "";

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-tight">Resultado do mês</h1>
        <p><Etiqueta>{ministerio.nome}</Etiqueta></p>
        {/* A conferência mostra o selo do mês que está aberto; repetir aqui em cima era a mesma informação duas vezes. */}
        {situacao && visao !== "conferencia" && <p><SeloSituacaoMes situacao={situacao.situacao} /></p>}
      </header>
      <Segmentado
        rotuloDoGrupo="Visões do resultado"
        opcoes={VISOES.map((v) => ({ rotulo: v.rotulo, href: `${base}?visao=${v.id}${noMes}`, atual: v.id === visao }))}
      />
      <MensagemAtencao texto={textoSemSexo(semSexo)} />
      {semSexo > 0 && (
        <Link href={`/ministerios/${ministerio.id}/equipe?filtro=sem-sexo`} className="self-start text-base font-bold text-marca underline underline-offset-4">
          Ver essas pessoas na Equipe
        </Link>
      )}
      {visao === "conferencia" && <ConferenciaDoMes ministerioId={ministerio.id} mes={mes} />}
      {visao === "relatorio" && <RelatorioDoMes ministerioId={ministerio.id} mes={mes} />}
      {visao === "limitacoes" && <LimitacoesDaGeracao ministerioId={ministerio.id} ativo={ministerio.ativo} />}
    </>
  );
}
