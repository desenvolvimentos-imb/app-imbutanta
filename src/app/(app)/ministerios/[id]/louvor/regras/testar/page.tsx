import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormularioTesteRegras } from "@/components/FormularioTesteRegras";
import { ListaErrosRegras } from "@/components/ListaErrosRegras";
import { SeloConsulta } from "@/components/SeloDisponibilidade";
import { lerConsultaGestor, listarConsultasMinisterio } from "@/lib/disponibilidade/consultas";
import { formatarDataCompleta } from "@/lib/disponibilidade/datas";
import { validarConjunto } from "@/lib/louvor/conjunto-regras";
import { contextoDeValidacao } from "@/lib/louvor/dados";
import { carregarRegras } from "../acesso";

export const metadata: Metadata = { title: "Testar as regras do Louvor" };

// Testar as regras em edição (006): escolhe a consulta e as datas, roda a geração com as regras em edição e com
// as vigentes, sem gravar nada, e mostra as diferenças. Sem edição, ou com erros, explica o que falta.
export default async function PaginaTestarRegras({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ consulta?: string }> }) {
  const { id } = await params;
  const { consulta: consultaId } = await searchParams;
  const { ministerio, conjunto } = await carregarRegras(id, `/ministerios/${id}/louvor/regras/testar`);
  const base = `/ministerios/${ministerio.id}/louvor/regras`;
  const voltar = <Link href={base} className="text-base font-medium text-blue-900 underline">← Regras do Louvor</Link>;

  if (!conjunto.edicao) {
    return (
      <>
        {voltar}
        <h1 className="text-2xl font-bold">Testar as regras</h1>
        <p role="status" className="rounded-lg border border-slate-500 bg-slate-100 p-3 text-base">
          Não há versão em edição. Para testar, <Link href={base} className="font-medium text-blue-900 underline">comece uma edição</Link>.
        </p>
      </>
    );
  }

  const contexto = await contextoDeValidacao(ministerio.id);
  if (!contexto) notFound();
  const erros = validarConjunto(conjunto.edicao.regras, contexto);
  if (erros.length > 0) {
    return (
      <>
        {voltar}
        <h1 className="text-2xl font-bold">Testar as regras</h1>
        <p className="text-base">A versão em edição tem erros e não pode ser testada. Corrija-os primeiro.</p>
        <ListaErrosRegras erros={erros} />
      </>
    );
  }

  const grade = consultaId ? await lerConsultaGestor(consultaId) : null;
  if (consultaId && (!grade || grade.consulta.ministerio_id !== ministerio.id)) notFound();
  if (grade) {
    return (
      <>
        <Link href={`${base}/testar`} className="text-base font-medium text-blue-900 underline">← Escolher outra consulta</Link>
        <h1 className="text-2xl font-bold">Testar as regras</h1>
        <FormularioTesteRegras ministerioId={ministerio.id} consulta={{ id: grade.consulta.id, titulo: grade.consulta.titulo }}
                               datas={grade.datas.map((d) => ({ data: d.data, rotulo: d.rotulo, passada: d.passada }))} />
      </>
    );
  }

  const consultas = await listarConsultasMinisterio(ministerio.id);
  return (
    <>
      {voltar}
      <h1 className="text-2xl font-bold">Testar as regras</h1>
      <p className="text-lg text-slate-800">
        Escolha a consulta de disponibilidade que serve de base. O teste usa as regras em edição e mostra o resultado ao lado do
        das regras vigentes, <strong>sem criar escalas nem mudar nada</strong>.
      </p>
      {consultas.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg">Ainda não há consulta de disponibilidade para o teste.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {consultas.map((c) => (
            <li key={c.id}>
              <Link href={`${base}/testar?consulta=${c.id}`} className="flex flex-col gap-2 rounded-lg border border-slate-400 p-4 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-lg font-semibold">{c.titulo}</p>
                  <SeloConsulta aberta={c.aberta} motivo={c.motivo_fechada} />
                </div>
                <p className="text-base text-slate-800">
                  {c.total_datas} {c.total_datas === 1 ? "data" : "datas"}{c.prazo && ` · prazo ${formatarDataCompleta(c.prazo)}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
