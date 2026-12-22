import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Etiqueta } from "@/components/base/Etiqueta";
import { FormularioConsulta } from "@/components/FormularioConsulta";
import { cultosParaEscala } from "@/lib/cultos/consultas";
import { exigirAcesso } from "@/lib/auth/sessao";
import { hoje } from "@/lib/disponibilidade/datas";
import { ehGestorDoMinisterio } from "@/lib/escalas/gestao";
import { obterMinisterio } from "@/lib/ministerios/consultas";
import { criarConsulta } from "../acoes";

export const metadata: Metadata = { title: "Nova consulta de disponibilidade" };

export default async function PaginaNovaConsulta({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const perfil = await exigirAcesso(`/ministerios/${id}/disponibilidade/nova`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !ministerio.ativo || !(await ehGestorDoMinisterio(perfil, ministerio.id))) notFound();

  const cultos = await cultosParaEscala();

  return (
    <>
      <div className="flex flex-col items-start gap-2">
        <h1 className="text-[28px] leading-tight">Nova consulta</h1>
        <Etiqueta>{ministerio.nome}</Etiqueta>
      </div>
      <p className="text-base text-tinta-suave">
        Os participantes de {ministerio.nome} marcarão em quais datas podem ser escalados. A consulta nasce aberta.
      </p>
      <FormularioConsulta acao={criarConsulta} ministerioId={ministerio.id} hoje={hoje()} cultos={cultos} rotuloBotao="Criar consulta" cancelarHref={`/ministerios/${ministerio.id}/disponibilidade`} />
    </>
  );
}
