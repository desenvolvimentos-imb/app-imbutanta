import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { classesCartao } from "@/components/base/Cartao";
import { AcoesConsulta } from "@/components/AcoesConsulta";
import { FormularioAdicionarDatas } from "@/components/FormularioAdicionarDatas";
import { FormularioConsulta } from "@/components/FormularioConsulta";
import { GradeDisponibilidade } from "@/components/GradeDisponibilidade";
import { ListaPreencherRespostas } from "@/components/PreencherResposta";
import { RemoverData } from "@/components/RemoverData";
import { SeloConsulta } from "@/components/SeloDisponibilidade";
import { cultosParaEscala } from "@/lib/cultos/consultas";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerConsultaGestor } from "@/lib/disponibilidade/consultas";
import { formatarDataCompleta, formatarDataConsulta, hoje, prazoVencido } from "@/lib/disponibilidade/datas";
import { adicionarDatas, editarConsulta, fecharConsulta, preencherResposta, reabrirConsulta, removerData } from "../acoes";

export const metadata: Metadata = { title: "Consulta de disponibilidade" };

// Grade e gestão de uma consulta. A leitura é por função do banco: quem não é líder do ministério
// (nem administrador) recebe nulo, e a tela mostra "não encontrado" sem revelar nada.
export default async function PaginaConsulta({ params }: { params: Promise<{ id: string; consultaId: string }> }) {
  const { id, consultaId } = await params;
  await exigirAcesso(`/ministerios/${id}/disponibilidade/${consultaId}`);
  const grade = await lerConsultaGestor(consultaId);
  if (!grade || grade.consulta.ministerio_id !== id) notFound();

  const { consulta } = grade;
  const hojeSp = hoje();
  const aberta = consulta.aberta;
  const ministerioAtivo = consulta.ministerio_ativo;
  const cultos = ministerioAtivo && aberta ? await cultosParaEscala() : [];

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-tight">{consulta.titulo}</h1>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[15px] text-tinta-suave">
          <SeloConsulta aberta={aberta} motivo={consulta.motivo_fechada} />
          <span>
            {consulta.ministerio}
            {consulta.prazo && ` · prazo ${formatarDataCompleta(consulta.prazo)}`}
          </span>
        </p>
      </div>
      {consulta.mensagem && <p className="rounded-cartao border border-borda bg-superficie p-4 text-base">{consulta.mensagem}</p>}

      <GradeDisponibilidade grade={grade} hrefFuncoes={`/ministerios/${id}/equipe`} podeCorrigir={ministerioAtivo} />

      <section aria-labelledby="titulo-preencher" className="flex flex-col gap-3">
        <h2 id="titulo-preencher" className="font-titulo text-xl font-extrabold text-tinta">Preencher ou corrigir respostas</h2>
        <p className="text-base text-tinta-suave">Para quem respondeu por outro meio. Vale também com a consulta fechada.</p>
        {ministerioAtivo ? (
          <ListaPreencherRespostas acao={preencherResposta} ministerioId={id} consultaId={consulta.id}
                                   datas={grade.datas} participantes={grade.participantes} />
        ) : (
          <p className="rounded-cartao border border-borda bg-superficie p-4 text-base">O ministério está desativado: as respostas não podem mais ser alteradas.</p>
        )}
      </section>

      {ministerioAtivo && (
        <section aria-labelledby="titulo-situacao" className="flex flex-col gap-3">
          <h2 id="titulo-situacao" className="font-titulo text-xl font-extrabold text-tinta">{aberta ? "Situação" : "Reabrir"}</h2>
          <AcoesConsulta ministerioId={id} consultaId={consulta.id} aberta={aberta}
                         prazoVencido={prazoVencido(consulta.prazo, hojeSp)} hoje={hojeSp}
                         fechar={fecharConsulta} reabrir={reabrirConsulta} />
        </section>
      )}

      {ministerioAtivo && aberta && (
        <>
          <section aria-labelledby="titulo-editar" className="flex flex-col gap-3">
            <h2 id="titulo-editar" className="font-titulo text-xl font-extrabold text-tinta">Editar consulta</h2>
            <FormularioConsulta acao={editarConsulta} ministerioId={id} consultaId={consulta.id} hoje={hojeSp}
                                inicial={{ titulo: consulta.titulo, mensagem: consulta.mensagem, prazo: consulta.prazo }}
                                rotuloBotao="Salvar alterações" />
          </section>

          <section aria-labelledby="titulo-datas" className="flex flex-col gap-3">
            <h2 id="titulo-datas" className="font-titulo text-xl font-extrabold text-tinta">Datas</h2>
            <ul className="flex flex-col gap-3">
              {grade.datas.map((d) => (
                <li key={d.id} className={`${classesCartao("padrao")} flex flex-col gap-2`}>
                  <p className="text-base font-extrabold">
                    {formatarDataConsulta(d.data)}
                    {d.rotulo && <span className="font-normal text-tinta-suave"> · {d.rotulo}</span>}
                  </p>
                  {grade.datas.length > 1 && (
                    <RemoverData acao={removerData} ministerioId={id} consultaId={consulta.id} dataId={d.id} data={d.data} />
                  )}
                </li>
              ))}
            </ul>
            <FormularioAdicionarDatas acao={adicionarDatas} ministerioId={id} consultaId={consulta.id}
                                      hoje={hojeSp} totalDatas={grade.datas.length} cultos={cultos} />
          </section>
        </>
      )}
    </>
  );
}
