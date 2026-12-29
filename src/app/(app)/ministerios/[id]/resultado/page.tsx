import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MensagemErro } from "@/components/MensagemErro";
import { TabelaRelatorio } from "@/components/TabelaRelatorio";
import { Etiqueta } from "@/components/base/Etiqueta";
import { Icone } from "@/components/base/Icone";
import { NavegacaoDeMes } from "@/components/base/NavegacaoDeMes";
import { classesBotao } from "@/components/estilos-botao";
import { mesAnterior, mesSeguinte } from "@/lib/agenda/grade";
import { exigirAcesso } from "@/lib/auth/sessao";
import { hoje } from "@/lib/disponibilidade/datas";
import { ErroDadosLouvor, lerDadosLouvor, ministerioTemGeracao } from "@/lib/louvor/dados";
import { primeiroDiaDoMes, rotuloDoMes } from "@/lib/louvor/mes";
import { ErroRegra } from "@/lib/louvor/regras";
import { participacoesNoMes } from "@/lib/louvor/mes-na-tela";
import { explicarAusencia } from "@/lib/louvor/relatorio";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Participações do mês" };

// "Ver todas as pessoas" (037): quantas vezes cada uma serve no mês e por quê, das escalas como estão agora. O que falta resolver fica na tabela do mês.
// Só quem gere, e só ministério com regras; os demais recebem "não encontrado". O banco confere de novo.
export default async function PaginaParticipacoes({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ mes?: string }> }) {
  const { id } = await params;
  const { mes: mesPedido } = await searchParams;
  await exigirAcesso(`/ministerios/${id}/resultado`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ministerioTemGeracao(ministerio.id))) notFound();

  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(mesPedido ?? "") ? `${mesPedido}-01` : primeiroDiaDoMes(hoje());
  const aaaaMm = mes.slice(0, 7);
  const base = `/ministerios/${ministerio.id}`;
  let linhas = null;
  let erro = "";
  try {
    const retrato = await lerDadosLouvor(ministerio.id, mes);
    if (retrato) {
      linhas = participacoesNoMes(retrato.dados).map((p) => ({
        pessoaId: p.pessoaId, nome: p.nome, participacoes: p.vezes,
        observacoes: p.explicacao ?? (p.vezes === 0 ? explicarAusencia(retrato.dados, p.pessoaId) : ""),
      }));
    }
  } catch (e) {
    if (!(e instanceof ErroDadosLouvor || e instanceof ErroRegra)) throw e;
    erro = e.message;
  }

  return (
    <>
      <Link href={`${base}?mes=${aaaaMm}`} className={`${classesBotao("link")} gap-1 self-start`}>
        <Icone nome="voltar" tamanho={20} />
        Voltar às escalas
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-tight">Participações do mês</h1>
        <p><Etiqueta>{ministerio.nome}</Etiqueta></p>
      </header>
      <NavegacaoDeMes rotulo="Mês das participações" nomeDoMes={rotuloDoMes(mes)}
        anteriorHref={`${base}/resultado?mes=${mesAnterior(aaaaMm)}`} proximoHref={`${base}/resultado?mes=${mesSeguinte(aaaaMm)}`}
        hojeHref={mes === primeiroDiaDoMes(hoje()) ? undefined : `${base}/resultado`} />
      {erro ? <MensagemErro texto={erro} /> : linhas && <TabelaRelatorio linhas={linhas} />}
    </>
  );
}
