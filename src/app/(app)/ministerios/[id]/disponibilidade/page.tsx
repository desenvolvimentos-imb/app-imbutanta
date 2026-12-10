import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { classesBotao } from "@/components/estilos-botao";
import { classesCartao } from "@/components/base/Cartao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { SeloConsulta } from "@/components/SeloDisponibilidade";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarConsultasMinisterio, type ResumoConsulta } from "@/lib/disponibilidade/consultas";
import { formatarDataCompleta } from "@/lib/disponibilidade/datas";
import { ehGestorDoMinisterio } from "@/lib/escalas/gestao";
import { obterMinisterio } from "@/lib/ministerios/consultas";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Disponibilidade do ministério" };

function Cartao({ ministerioId, c }: { ministerioId: string; c: ResumoConsulta }) {
  return (
    <li>
      <Link href={`/ministerios/${ministerioId}/disponibilidade/${c.id}`}
            className={`${classesCartao("padrao")} flex h-full flex-col gap-2 hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca`}>
        <div className="flex items-start justify-between gap-2">
          <p className="break-words font-titulo text-[17px] font-extrabold leading-snug text-tinta">{c.titulo}</p>
          <SeloConsulta aberta={c.aberta} motivo={c.motivo_fechada} />
        </div>
        <p className="text-[15px] text-tinta-suave">
          {c.total_datas} {c.total_datas === 1 ? "data" : "datas"}
          {c.prazo && ` · prazo ${formatarDataCompleta(c.prazo)}`}
        </p>
        {c.aberta && c.sem_resposta_nenhuma > 0 && (
          <p>
            <Etiqueta tom="atencao" icone="ajuda">
              {c.sem_resposta_nenhuma} {c.sem_resposta_nenhuma === 1 ? "pessoa ainda não respondeu" : "pessoas ainda não responderam"}
            </Etiqueta>
          </p>
        )}
      </Link>
    </li>
  );
}

// Lista de consultas do ministério: abertas e histórico. Só quem gere o ministério (líder ou
// administrador); os demais recebem "não encontrado". O banco confere de novo (RF-027).
export default async function PaginaConsultasMinisterio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const perfil = await exigirAcesso(`/ministerios/${id}/disponibilidade`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ehGestorDoMinisterio(perfil, ministerio.id))) notFound();

  const consultas = await listarConsultasMinisterio(ministerio.id);
  const abertas = consultas.filter((c) => c.aberta);
  const historico = consultas.filter((c) => !c.aberta);

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="text-[28px] leading-tight">Disponibilidade</h1>
        {ministerio.ativo && (
          <Link href={`/ministerios/${ministerio.id}/disponibilidade/nova`} className={`${classesBotao("primario")} lg:w-auto lg:px-8`}>
            Nova consulta
          </Link>
        )}
      </div>

      <section aria-labelledby="titulo-abertas" className="flex flex-col gap-3">
        <h2 id="titulo-abertas" className="font-titulo text-xl font-extrabold text-tinta">Abertas</h2>
        {abertas.length === 0 ? (
          <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Nenhuma consulta aberta.</p>
        ) : (
          <GradeDeCartoes>{abertas.map((c) => <Cartao key={c.id} ministerioId={ministerio.id} c={c} />)}</GradeDeCartoes>
        )}
      </section>

      <section aria-labelledby="titulo-historico" className="flex flex-col gap-3">
        <h2 id="titulo-historico" className="font-titulo text-xl font-extrabold text-tinta">Histórico</h2>
        {historico.length === 0 ? (
          <p className="rounded-cartao border border-borda bg-superficie p-4 text-base text-tinta-suave">Nenhuma consulta fechada.</p>
        ) : (
          <GradeDeCartoes>{historico.map((c) => <Cartao key={c.id} ministerioId={ministerio.id} c={c} />)}</GradeDeCartoes>
        )}
      </section>
    </>
  );
}
