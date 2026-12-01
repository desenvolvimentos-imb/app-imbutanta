import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EditorDependencias } from "@/components/EditorDependencias";
import { EditorExcecoesAcumulo } from "@/components/EditorExcecoesAcumulo";
import { EditorGruposFamiliares } from "@/components/EditorGruposFamiliares";
import { EditorSexo } from "@/components/EditorSexo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarDadosApoio, ministerioTemGeracao } from "@/lib/louvor/dados";
import { obterMinisterio } from "@/lib/ministerios/consultas";

export const metadata: Metadata = { title: "Cadastros de apoio do Louvor" };

// Cadastros que alimentam as regras da geração. Só gestor de ministério com regras; os demais veem
// "não encontrado". Sexo, grupos e dependências nunca aparecem para participantes comuns.
export default async function PaginaCadastrosLouvor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirAcesso(`/ministerios/${id}/louvor/cadastros`);
  const ministerio = await obterMinisterio(id);
  if (!ministerio || !(await ministerioTemGeracao(ministerio.id))) notFound();
  const dados = await listarDadosApoio(ministerio.id);
  if (!dados) notFound();

  return (
    <>
      <Link href={`/ministerios/${ministerio.id}/louvor`} className="text-base font-medium text-blue-900 underline">
        ← Escalas automáticas
      </Link>
      <h1 className="text-2xl font-bold">Cadastros de apoio</h1>
      <p role="note" className="rounded-lg border border-slate-500 bg-slate-100 p-3 text-base">
        Visível apenas a líderes e administradores. Esses dados só são usados para montar as escalas.
      </p>
      {!ministerio.ativo ? (
        <p role="status" className="rounded-lg border border-slate-500 bg-slate-100 p-3 text-base">
          Ministério desativado: não é possível alterar os cadastros.
        </p>
      ) : (
        <>
          <section aria-labelledby="titulo-sexo" className="flex flex-col gap-3">
            <h2 id="titulo-sexo" className="text-xl font-semibold">Sexo dos participantes</h2>
            <p className="text-base text-slate-800">Usado somente para formar dois vocais femininos e um masculino.</p>
            <EditorSexo ministerioId={ministerio.id} participantes={dados.participantes} />
          </section>
          <section aria-labelledby="titulo-grupos" className="flex flex-col gap-3">
            <h2 id="titulo-grupos" className="text-xl font-semibold">Grupos familiares</h2>
            <EditorGruposFamiliares ministerioId={ministerio.id} grupos={dados.grupos} participantes={dados.participantes} />
          </section>
          <section aria-labelledby="titulo-dependencias" className="flex flex-col gap-3">
            <h2 id="titulo-dependencias" className="text-xl font-semibold">Dependências entre pessoas</h2>
            <EditorDependencias ministerioId={ministerio.id} dependencias={dados.dependencias} participantes={dados.participantes} />
          </section>
          <section aria-labelledby="titulo-excecoes" className="flex flex-col gap-3">
            <h2 id="titulo-excecoes" className="text-xl font-semibold">Exceções de acúmulo</h2>
            <EditorExcecoesAcumulo ministerioId={ministerio.id} excecoes={dados.excecoes} participantes={dados.participantes} funcoes={dados.funcoes} />
          </section>
        </>
      )}
    </>
  );
}
