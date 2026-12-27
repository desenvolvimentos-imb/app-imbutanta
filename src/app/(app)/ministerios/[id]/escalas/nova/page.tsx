import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Etiqueta } from "@/components/base/Etiqueta";
import { FormularioEscala } from "@/components/FormularioEscala";
import { exigirAcesso } from "@/lib/auth/sessao";
import { cultosParaEscala } from "@/lib/cultos/consultas";
import { ehGestorDoMinisterio } from "@/lib/escalas/gestao";
import { obterMinisterio } from "@/lib/ministerios/consultas";
import { criarEscala } from "../acoes";

export const metadata: Metadata = { title: "Nova escala" };

export default async function PaginaNovaEscala({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ culto?: string }> }) {
  const { id } = await params;
  const perfil = await exigirAcesso(`/ministerios/${id}/escalas/nova`);

  const ministerio = await obterMinisterio(id);
  if (!ministerio || !ministerio.ativo || !(await ehGestorDoMinisterio(perfil, ministerio.id))) notFound();

  // Culto sem horário (dia inteiro) não pode ser escolhido: a escala precisa de um.
  const cultos = (await cultosParaEscala()).filter((c) => c.hora_inicio !== null);

  // Vindo da aba Cultos (035), o culto já chega escolhido.
  const pedido = (await searchParams).culto;
  const cultoInicial = cultos.find((c) => c.ocorrencia_id === pedido)?.ocorrencia_id;

  return (
    <>
      <div className="flex flex-col items-start gap-2">
        <h1 className="text-[28px] leading-tight">Nova escala</h1>
        <Etiqueta>{ministerio.nome}</Etiqueta>
      </div>
      <p className="text-base text-tinta-suave">
        A escala nasce como rascunho: só você e os administradores a veem até você publicá-la.
      </p>
      <FormularioEscala acao={criarEscala} cultos={cultos} cultoInicial={cultoInicial} ministerioId={ministerio.id} rotuloBotao="Criar escala" cancelarHref={`/ministerios/${ministerio.id}`} />
    </>
  );
}
