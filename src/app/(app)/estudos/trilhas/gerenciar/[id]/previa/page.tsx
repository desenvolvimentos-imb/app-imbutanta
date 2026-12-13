import type { Metadata } from "next";
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { LeituraTrilha } from "@/components/LeituraTrilha";
import { TrilhaIndisponivel } from "@/components/TrilhaIndisponivel";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerTrilha, listarPassosDoLeitor } from "@/lib/trilhas/consultas";
import { validarId } from "@/lib/trilhas/validacao";

export const metadata: Metadata = { title: "Prévia da trilha" };

// A prévia (feature 019, RF-006): a MESMA tela do leitor, com os mesmos componentes e só os passos disponíveis, sem publicar nada. Em rascunho, o progresso
// mostrado é o de quem está vendo a prévia.
export default async function PaginaPreviaTrilha({ params }: { params: Promise<{ id: string }> }) {
  await exigirAcesso("/estudos/trilhas/gerenciar");
  const { id } = await params;
  const valido = validarId(id);
  const trilha = valido.ok ? await lerTrilha(valido.valor) : null;
  if (!trilha || !trilha.gerenciavel) return <TrilhaIndisponivel />;
  const passos = await listarPassosDoLeitor(trilha.id);
  return (
    <>
      <p role="status" className="rounded-controle border-2 border-marca bg-marca-clara p-3 text-base font-medium text-marca" data-testid="alerta-previa-trilha">
        Prévia: é assim que a trilha aparece para quem a lê. Nada foi publicado por ver esta tela. Passos cujo estudo não está publicado não aparecem aqui.
      </p>
      <LeituraTrilha nome={trilha.nome} descricao={trilha.descricao} passos={passos} />
      <Link href={`/estudos/trilhas/gerenciar/${trilha.id}`} className={`${classesBotao("link")} w-fit font-bold`}>
        Voltar à edição
      </Link>
    </>
  );
}
