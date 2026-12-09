import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ImpressaoRelatorio } from "@/components/ImpressaoRelatorio";
import { exigirAcesso } from "@/lib/auth/sessao";
import { carregarRelatorioSemNomes, nomeDoEscopo } from "@/lib/relatorios/consultas";
import { ErroSemAcessoRelatorio } from "@/lib/relatorios/erros";
import { lerPedido } from "@/lib/relatorios/pedido";
import { ESCOPO_TODOS } from "@/lib/relatorios/tipos";
import { decide } from "@/lib/navegacao/definicao";

export const metadata: Metadata = { title: "Relatório para imprimir" };

// A versão limpa para reuniões (feature 020): só números agregados, sem nomes de pessoas e sem o equilíbrio das escalas.
// Quem não é administrador nem líder, ou não tem acesso a esse ministério, vê a mesma resposta de uma página que não existe.
export default async function PaginaImprimirRelatorio({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const perfil = await exigirAcesso("/relatorios/imprimir");
  if (!decide({ papel: perfil.papel, lidera: perfil.lidera })) notFound();

  const bruto = await searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(bruto)) if (typeof v === "string") params.set(k, v);
  const lido = lerPedido(params);
  if (!lido.ok) notFound();

  let dados;
  try {
    dados = await carregarRelatorioSemNomes(lido.pedido, await nomeDoEscopo(lido.pedido.escopo));
  } catch (e) {
    if (e instanceof ErroSemAcessoRelatorio) notFound();
    throw e;
  }
  return <ImpressaoRelatorio dados={dados} ministerioId={lido.pedido.escopo === ESCOPO_TODOS ? null : lido.pedido.escopo} />;
}
