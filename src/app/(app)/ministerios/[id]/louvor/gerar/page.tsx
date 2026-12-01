import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormularioGeracao } from "@/components/FormularioGeracao";
import { exigirAcesso } from "@/lib/auth/sessao";
import { SeloConsulta } from "@/components/SeloDisponibilidade";
import { lerConsultaGestor, listarConsultasMinisterio } from "@/lib/disponibilidade/consultas";
import { formatarDataCompleta } from "@/lib/disponibilidade/datas";
import { lerDadosLouvor, listarDadosApoio, ministerioTemGeracao } from "@/lib/louvor/dados";
import { primeiroDiaDoMes } from "@/lib/louvor/mes";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Gerar escalas do Louvor" };

// Gerar escalas: primeiro a consulta de disponibilidade (passo 1, por link), depois as datas dela.
// Só gestor de ministério com regras; os demais recebem "não encontrado".
export default async function PaginaGerarEscalas({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ consulta?: string }>;
}) {
  const { id } = await params;
  const { consulta: consultaId } = await searchParams;
  await exigirAcesso(`/ministerios/${id}/louvor/gerar`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ministerioTemGeracao(ministerio.id))) notFound();

  const voltar = (
    <Link href={`/ministerios/${ministerio.id}/louvor`} className="text-base font-medium text-blue-900 underline">
      ← Escalas automáticas
    </Link>
  );

  if (!ministerio.ativo) {
    return (
      <>
        {voltar}
        <h1 className="text-2xl font-bold">Gerar escalas</h1>
        <p role="status" className="rounded-lg border border-slate-500 bg-slate-100 p-3 text-base">Ministério desativado: não é possível gerar escalas.</p>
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
        <Link href={`/ministerios/${ministerio.id}/louvor/gerar`} className="text-base font-medium text-blue-900 underline">
          ← Escolher outra consulta
        </Link>
        <h1 className="text-2xl font-bold">Gerar escalas</h1>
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
  return (
    <>
      {voltar}
      <h1 className="text-2xl font-bold">Gerar escalas</h1>
      <p className="text-lg text-slate-800">Escolha a consulta de disponibilidade que serve de base.</p>
      {consultas.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg">
          Ainda não há consulta de disponibilidade.{" "}
          <Link href={`/ministerios/${ministerio.id}/disponibilidade/nova`} className="font-medium text-blue-900 underline">Criar uma consulta</Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {consultas.map((c) => (
            <li key={c.id}>
              <Link href={`/ministerios/${ministerio.id}/louvor/gerar?consulta=${c.id}`}
                    className="flex flex-col gap-2 rounded-lg border border-slate-400 p-4 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-lg font-semibold">{c.titulo}</p>
                  <SeloConsulta aberta={c.aberta} motivo={c.motivo_fechada} />
                </div>
                <p className="text-base text-slate-800">
                  {c.total_datas} {c.total_datas === 1 ? "data" : "datas"}
                  {c.prazo && ` · prazo ${formatarDataCompleta(c.prazo)}`}
                </p>
                {c.sem_resposta_nenhuma > 0 && (
                  <p className="text-base font-medium text-amber-950">
                    {c.sem_resposta_nenhuma} {c.sem_resposta_nenhuma === 1 ? "pessoa ainda não respondeu" : "pessoas ainda não responderam"}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
