import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Etiqueta } from "@/components/base/Etiqueta";
import { FormularioEscala } from "@/components/FormularioEscala";
import { exigirAcesso } from "@/lib/auth/sessao";
import { ehGestorDoMinisterio } from "@/lib/escalas/gestao";
import { obterMinisterio } from "@/lib/ministerios/consultas";
import { criarEscala } from "../acoes";

export const metadata: Metadata = { title: "Nova escala" };

export default async function PaginaNovaEscala({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const perfil = await exigirAcesso(`/ministerios/${id}/escalas/nova`);

  const ministerio = await obterMinisterio(id);
  if (!ministerio || !ministerio.ativo || !(await ehGestorDoMinisterio(perfil, ministerio.id))) notFound();

  return (
    <>
      <div className="flex flex-col items-start gap-2">
        <h1 className="text-[28px] leading-tight">Nova escala</h1>
        <Etiqueta>{ministerio.nome}</Etiqueta>
      </div>
      <p className="text-base text-tinta-suave">
        A escala nasce como rascunho: só você e os administradores a veem até você publicá-la.
      </p>
      <FormularioEscala acao={criarEscala} ministerioId={ministerio.id} rotuloBotao="Criar escala" cancelarHref={`/ministerios/${ministerio.id}/escalas`} />
    </>
  );
}
