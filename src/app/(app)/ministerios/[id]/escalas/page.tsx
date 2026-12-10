import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Segmentado } from "@/components/base/Segmentado";
import { CartaoEscala } from "@/components/CartaoEscala";
import { classesBotao } from "@/components/estilos-botao";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarEscalasMinisterio } from "@/lib/escalas/consultas";
import { ehGestorDoMinisterio } from "@/lib/escalas/gestao";
import { listarMinhasParticipacoes, obterMinisterio } from "@/lib/ministerios/consultas";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Escalas do ministério" };

// Em Next.js 16, `params` e `searchParams` são Promises e precisam de await.
export default async function PaginaEscalas({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ passadas?: string }>;
}) {
  const { id } = await params;
  const { passadas } = await searchParams;
  const verPassadas = passadas === "1";
  const perfil = await exigirAcesso(`/ministerios/${id}/escalas`);

  const ministerio = await obterMinisterio(id);
  if (!ministerio) notFound();

  const [escalas, gestor, participacoes] = await Promise.all([
    listarEscalasMinisterio(ministerio.id, verPassadas),
    ehGestorDoMinisterio(perfil, ministerio.id),
    listarMinhasParticipacoes(),
  ]);
  // Quem não participa nem gere o ministério recebe "não encontrado": a tela não revela nada.
  // (O banco já devolve lista vazia a essas pessoas; isto só evita mostrar uma tela vazia.)
  const participa = participacoes.some((p) => p.ministerio_id === ministerio.id);
  if (!gestor && !participa) notFound();

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="text-[28px] leading-tight">Escalas</h1>
        {gestor && ministerio.ativo && (
          <Link href={`/ministerios/${ministerio.id}/escalas/nova`} className={`${classesBotao("primario")} lg:w-auto lg:px-8`}>
            Nova escala
          </Link>
        )}
      </div>

      <Segmentado
        rotuloDoGrupo="Período"
        opcoes={[
          { rotulo: "Próximas", href: `/ministerios/${ministerio.id}/escalas`, atual: !verPassadas },
          { rotulo: "Passadas", href: `/ministerios/${ministerio.id}/escalas?passadas=1`, atual: verPassadas },
        ]}
      />

      {escalas.length === 0 ? (
        <EstadoVazio
          icone="calendario"
          titulo={verPassadas ? "Nenhuma escala passada." : "Nenhuma escala próxima."}
          texto={gestor && ministerio.ativo && !verPassadas ? "Crie a primeira escala: ela nasce como rascunho e só aparece para os participantes depois de publicada." : undefined}
        />
      ) : (
        <GradeDeCartoes>
          {escalas.map((e) => (
            <CartaoEscala key={e.id} ministerioId={ministerio.id} escala={e} />
          ))}
        </GradeDeCartoes>
      )}
    </>
  );
}
