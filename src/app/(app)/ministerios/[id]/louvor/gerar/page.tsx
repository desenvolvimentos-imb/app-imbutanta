import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { MontarMes } from "@/components/louvor/MontarMes";
import { MensagemInfo } from "@/components/MensagemErro";
import { exigirAcesso } from "@/lib/auth/sessao";
import { cultosParaEscala } from "@/lib/cultos/consultas";
import { lerConsultaGestor, listarConsultasMinisterio } from "@/lib/disponibilidade/consultas";
import { hoje } from "@/lib/disponibilidade/datas";
import { lerDadosLouvor, listarDadosApoio, ministerioTemGeracao } from "@/lib/louvor/dados";
import { idsSemSexoNaComposicao, textoSemSexo } from "@/lib/louvor/sem-sexo";
import { consultaDoMes } from "@/lib/louvor/mes-na-tela";
import { primeiroDiaDoMes, rotuloDoMes } from "@/lib/louvor/mes";
import { consultaPreEscolhida } from "@/lib/ministerios/organizacao";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Montar o mês" };

// Montar as escalas de um mês (037): as datas e o horário vêm da consulta de disponibilidade e da agenda; o líder só diz quem ministra (se quiser) e
// o que vale só neste mês. Só gestor de ministério com regras; os demais recebem "não encontrado". `?consulta=` continua aceito (links antigos).
export default async function PaginaMontarMes({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ mes?: string; consulta?: string }> }) {
  const { id } = await params;
  const { mes: mesPedido, consulta: consultaPedida } = await searchParams;
  await exigirAcesso(`/ministerios/${id}/louvor/gerar`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ministerioTemGeracao(ministerio.id))) notFound();
  const base = `/ministerios/${ministerio.id}`;
  const hojeSp = hoje();

  if (!ministerio.ativo) {
    return (
      <>
        <h1 className="text-[28px] leading-tight">Montar o mês</h1>
        <MensagemInfo texto="Ministério desativado: não é possível montar escalas." />
      </>
    );
  }

  let mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(mesPedido ?? "") ? `${mesPedido}-01` : null;
  if (!mes) {
    const escolhida = consultaPedida ?? consultaPreEscolhida(await listarConsultasMinisterio(ministerio.id));
    const grade = escolhida ? await lerConsultaGestor(escolhida) : null;
    if (consultaPedida && grade?.consulta.ministerio_id !== ministerio.id) notFound();
    mes = primeiroDiaDoMes((grade?.datas.find((d) => !d.passada) ?? grade?.datas[0])?.data ?? hojeSp);
  }
  const [apoio, retrato, cultos] = await Promise.all([listarDadosApoio(ministerio.id), lerDadosLouvor(ministerio.id, mes), cultosParaEscala()]);
  if (!apoio || !retrato) notFound();
  const { dados, ultimaGeracao } = retrato;
  const consulta = consultaDoMes(dados, consultaPedida);
  const datas = (consulta?.datas ?? []).filter((d) => d >= hojeSp);
  const nomeDoMes = rotuloDoMes(mes).split(" ")[0];

  const voltar = (
    <Link href={`${base}?mes=${mes.slice(0, 7)}`} className={`${classesBotao("link")} gap-1 self-start`}>
      <Icone nome="voltar" tamanho={20} />
      Voltar às escalas
    </Link>
  );
  if (!consulta || datas.length === 0) {
    return (
      <>
        {voltar}
        <h1 className="text-[28px] leading-tight">Montar {nomeDoMes}</h1>
        <EstadoVazio icone="calendario" titulo={consulta ? "As datas deste mês já passaram." : `Ninguém respondeu sobre ${nomeDoMes} ainda.`}
          texto={consulta ? undefined : "Pergunte primeiro quem pode servir em cada data."}
          acao={consulta ? undefined : <Link href={`${base}/disponibilidade/nova`} className={classesBotao("primario")}>Perguntar a disponibilidade</Link>} />
      </>
    );
  }

  const escalaNa = (data: string, situacao: string) => dados.escalas.some((e) => e.data === data && e.situacao === situacao);
  const publicadas = datas.filter((d) => escalaNa(d, "publicada"));
  const paraMontar = datas.filter((d) => !publicadas.includes(d));
  const semCulto = paraMontar.filter((d) => cultos.filter((c) => c.data === d && c.hora_inicio).length !== 1);
  const semSexo = textoSemSexo(idsSemSexoNaComposicao(apoio.participantes).length);
  return (
    <>
      {voltar}
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] leading-tight">Montar {nomeDoMes}</h1>
        <p className="text-base text-tinta-suave">
          {consulta.responderam} de {consulta.total} pessoas responderam.{" "}
          <Link href={`${base}/disponibilidade/${consulta.id}`} className="font-bold text-marca underline underline-offset-4">Ver a disponibilidade</Link>
        </p>
      </div>
      {semSexo && (
        <div className="flex flex-col gap-2">
          <MensagemInfo texto={semSexo} />
          <Link href={`${base}/equipe?filtro=sem-sexo`} className={`${classesBotao("link")} self-start`}>Ver quem é</Link>
        </div>
      )}
      <MontarMes
        key={mes}
        ministerioId={ministerio.id} consultaId={consulta.id} datas={paraMontar} publicadas={publicadas} semCulto={semCulto}
        rascunhos={paraMontar.filter((d) => escalaNa(d, "rascunho"))}
        horario={ultimaGeracao?.horario ?? "19:00"}
        pessoas={apoio.participantes.map((p) => ({ id: p.id, nome: p.nome, funcoes: p.aptidoes.map((a) => a.funcao_id) }))}
        funcoes={apoio.funcoes}
        ministrosAntes={(ultimaGeracao?.ministros ?? []).map((m) => ({ pessoa: m.pessoaId, data: m.data }))}
        combinadosAntes={dados.restricoesMes.map((r) => r.tipo === "limite_participacoes"
          ? { tipo: r.tipo, pessoa: r.pessoaId, limitePreferido: r.limitePreferido, limiteMaximo: r.limiteMaximo }
          : r.tipo === "funcao_proibida" ? { tipo: r.tipo, pessoa: r.pessoaId, funcao: r.funcaoId } : { tipo: r.tipo, pessoa: r.pessoaId, funcao: r.funcaoId, datas: r.datas })}
      />
    </>
  );
}
