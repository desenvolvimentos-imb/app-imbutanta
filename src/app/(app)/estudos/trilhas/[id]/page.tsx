import type { Metadata } from "next";
import Link from "next/link";
import { TrilhaIndisponivel } from "@/components/TrilhaIndisponivel";
import { LeituraTrilha } from "@/components/LeituraTrilha";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerTrilha, listarPassosDoLeitor } from "@/lib/trilhas/consultas";
import { validarId } from "@/lib/trilhas/validacao";

export const metadata: Metadata = { title: "Trilha" };

// Uma trilha como o leitor a vê (feature 019, RF-014 a RF-019). Trilha que não existe, em rascunho/arquivada (para quem só lê) ou de um ministério que a pessoa
// não integra dão a MESMA tela: o banco devolve 0 linhas nos três casos. Só aparecem os passos disponíveis; nunca o título de um estudo ilegível.
export default async function PaginaTrilha({ params }: { params: Promise<{ id: string }> }) {
  await exigirAcesso("/estudos");
  const { id } = await params;
  const valido = validarId(id);
  const trilha = valido.ok ? await lerTrilha(valido.valor) : null;
  // Quem gerencia pode abrir rascunho e arquivada pela gestão; aqui só se lê o que está publicado.
  if (!trilha || trilha.situacao !== "publicado") return <TrilhaIndisponivel />;
  const passos = await listarPassosDoLeitor(trilha.id);
  return (
    <>
      <LeituraTrilha nome={trilha.nome} descricao={trilha.descricao} passos={passos} />
      <Link href="/estudos/trilhas" className="text-lg font-semibold text-blue-900 underline focus:outline-3 focus:outline-offset-2 focus:outline-blue-700">
        Voltar às trilhas
      </Link>
    </>
  );
}
