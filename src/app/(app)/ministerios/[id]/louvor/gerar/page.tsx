import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Cartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { FormularioGeracao } from "@/components/FormularioGeracao";
import { MensagemInfo } from "@/components/MensagemErro";
import { exigirAcesso } from "@/lib/auth/sessao";
import { SeloConsulta } from "@/components/SeloDisponibilidade";
import { lerConsultaGestor, listarConsultasMinisterio } from "@/lib/disponibilidade/consultas";
import { formatarDataCompleta } from "@/lib/disponibilidade/datas";
import { lerDadosLouvor, listarDadosApoio, ministerioTemGeracao } from "@/lib/louvor/dados";
import { primeiroDiaDoMes } from "@/lib/louvor/mes";
import { consultaPreEscolhida } from "@/lib/ministerios/organizacao";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Gerar a partir da disponibilidade" };

// Gerar escalas: primeiro a consulta de disponibilidade (passo 1, por link), depois as datas dela.
// Só gestor de ministério com regras; os demais recebem "não encontrado".
export default async function PaginaGerarEscalas({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ consulta?: string; escolher?: string }>;
}) {
  const { id } = await params;
  const { consulta: consultaId, escolher } = await searchParams;
  await exigirAcesso(`/ministerios/${id}/louvor/gerar`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ministerioTemGeracao(ministerio.id))) notFound();

  if (!ministerio.ativo) {
    return (
      <>
        <h1 className="text-[28px] leading-tight">Gerar a partir da disponibilidade</h1>
        <MensagemInfo texto="Ministério desativado: não é possível gerar escalas." />
      </>
    );
  }

  // Passo 1: com uma consulta escolhida, mostra as datas dela
  const grade = consultaId ? await lerConsultaGestor(consultaId) : null;
  if (consultaId && (!grade || grade.consulta.ministerio_id !== ministerio.id)) notFound();
  if (grade) {
    // O que o líder usou na última geração do MESMO mês (o mês das primeiras datas que ainda dá para gerar)
    const primeiraDataFutura = grade.datas.find((d) => !d.passada)?.data ?? grade.datas[0]?.data;
    const mesDoPreenchimento = primeiraDataFutura ? primeiroDiaDoMes(primeiraDataFutura) : "";
    const [apoio, retrato] = await Promise.all([
      listarDadosApoio(ministerio.id),
      mesDoPreenchimento ? lerDadosLouvor(ministerio.id, mesDoPreenchimento) : Promise.resolve(null),
    ]);
    if (!apoio) notFound();
    const prefill = {
      mes: mesDoPreenchimento,
      evento: retrato?.ultimaGeracao?.evento ?? null,
      horario: retrato?.ultimaGeracao?.horario ?? null,
      ministros: retrato?.ultimaGeracao?.ministros.map((m) => ({ pessoa: m.pessoaId, data: m.data })) ?? [],
      restricoes: (retrato?.dados.restricoesMes ?? []).map((r) =>
        r.tipo === "limite_participacoes"
          ? { tipo: r.tipo, pessoa: r.pessoaId, limitePreferido: r.limitePreferido, limiteMaximo: r.limiteMaximo }
          : r.tipo === "funcao_proibida"
            ? { tipo: r.tipo, pessoa: r.pessoaId, funcao: r.funcaoId }
            : { tipo: r.tipo, pessoa: r.pessoaId, funcao: r.funcaoId, datas: r.datas }),
    };
    return (
      <>
        <Link href={`/ministerios/${ministerio.id}/louvor/gerar?escolher=1`} className={`${classesBotao("link")} gap-1 self-start`}>
          <Icone nome="voltar" tamanho={20} />
          Escolher outra consulta
        </Link>
        <h1 className="text-[28px] leading-tight">Gerar a partir da disponibilidade</h1>
        <FormularioGeracao
          ministerioId={ministerio.id}
          consulta={{ id: grade.consulta.id, titulo: grade.consulta.titulo }}
          datas={grade.datas.map((d) => ({ data: d.data, rotulo: d.rotulo, passada: d.passada }))}
          pessoas={apoio.participantes}
          funcoes={apoio.funcoes}
          prefill={prefill}
        />
      </>
    );
  }

  const consultas = await listarConsultasMinisterio(ministerio.id);
  // 027: a consulta aberta mais recente já vem escolhida; quem quer outra volta por "Escolher outra consulta" (?escolher=1).
  const preEscolhida = escolher === "1" ? null : consultaPreEscolhida(consultas);
  if (preEscolhida) redirect(`/ministerios/${ministerio.id}/louvor/gerar?consulta=${preEscolhida}`);
  return (
    <>
      <Link href={`/ministerios/${ministerio.id}`} className={`${classesBotao("link")} gap-1 self-start`}>
        <Icone nome="voltar" tamanho={20} />
        Voltar às escalas
      </Link>
      <h1 className="text-[28px] leading-tight">Gerar a partir da disponibilidade</h1>
      <p className="text-base text-tinta-suave">Escolha a consulta de disponibilidade que serve de base.</p>
      {consultas.length === 0 ? (
        <EstadoVazio
          icone="calendario"
          titulo="Ainda não há consulta de disponibilidade."
          acao={<Link href={`/ministerios/${ministerio.id}/disponibilidade/nova`} className={classesBotao("primario")}>Criar uma consulta</Link>}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {consultas.map((c) => (
            <li key={c.id}>
              <Cartao como="a" href={`/ministerios/${ministerio.id}/louvor/gerar?consulta=${c.id}`} variante="acao" className="h-full">
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-titulo text-lg font-extrabold">{c.titulo}</span>
                  <span className="text-base text-tinta-suave">
                    {c.total_datas} {c.total_datas === 1 ? "data" : "datas"}
                    {c.prazo && ` · prazo ${formatarDataCompleta(c.prazo)}`}
                  </span>
                  {c.sem_resposta_nenhuma > 0 && (
                    <span className="text-base font-bold text-atencao-texto">
                      {c.sem_resposta_nenhuma} {c.sem_resposta_nenhuma === 1 ? "pessoa ainda não respondeu" : "pessoas ainda não responderam"}
                    </span>
                  )}
                </span>
                <SeloConsulta aberta={c.aberta} motivo={c.motivo_fechada} />
                <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
              </Cartao>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
