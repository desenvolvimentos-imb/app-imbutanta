import type { Metadata } from "next";
import Link from "next/link";
import { Cartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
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
  if (!conjunto.edicao) {
    return (
      <>
        <h1 className="text-[28px] leading-tight">Testar as regras</h1>
        <div role="status" className="rounded-controle border-2 border-marca bg-marca-clara p-3 text-base text-tinta">
          Não há versão em edição. Para testar, <Link href={base} className="font-bold text-marca underline">comece uma edição</Link>.
        </div>
      </>
    );
  }

  const contexto = await contextoDeValidacao(ministerio.id);
  if (!contexto) notFound();
  const erros = validarConjunto(conjunto.edicao.regras, contexto);
  if (erros.length > 0) {
    return (
      <>
        <h1 className="text-[28px] leading-tight">Testar as regras</h1>
        <p className="text-base text-tinta">A versão em edição tem erros e não pode ser testada. Corrija-os primeiro.</p>
        <ListaErrosRegras erros={erros} />
      </>
    );
  }

  const grade = consultaId ? await lerConsultaGestor(consultaId) : null;
  if (consultaId && (!grade || grade.consulta.ministerio_id !== ministerio.id)) notFound();
  if (grade) {
    return (
      <>
        <Link href={`${base}/testar`} className={`${classesBotao("link")} gap-1 self-start`}><Icone nome="voltar" tamanho={20} />Escolher outra consulta</Link>
        <h1 className="text-[28px] leading-tight">Testar as regras</h1>
        <FormularioTesteRegras ministerioId={ministerio.id} consulta={{ id: grade.consulta.id, titulo: grade.consulta.titulo }}
                               datas={grade.datas.map((d) => ({ data: d.data, rotulo: d.rotulo, passada: d.passada }))} />
      </>
    );
  }

  const consultas = await listarConsultasMinisterio(ministerio.id);
  return (
    <>
      <h1 className="text-[28px] leading-tight">Testar as regras</h1>
      <p className="text-base text-tinta-suave">
        Escolha a consulta de disponibilidade que serve de base. O teste usa as regras em edição e mostra o resultado ao lado do
        das regras vigentes, <strong>sem criar escalas nem mudar nada</strong>.
      </p>
      {consultas.length === 0 ? (
        <EstadoVazio icone="calendario" titulo="Ainda não há consulta de disponibilidade para o teste." />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {consultas.map((c) => (
            <li key={c.id}>
              <Cartao como="a" href={`${base}/testar?consulta=${c.id}`} variante="acao" className="h-full">
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-titulo text-lg font-extrabold">{c.titulo}</span>
                  <span className="text-base text-tinta-suave">
                    {c.total_datas} {c.total_datas === 1 ? "data" : "datas"}{c.prazo && ` · prazo ${formatarDataCompleta(c.prazo)}`}
                  </span>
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
