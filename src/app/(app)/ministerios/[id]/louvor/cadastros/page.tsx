import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icone } from "@/components/base/Icone";
import { MensagemInfo } from "@/components/MensagemErro";
import { EditorDependencias } from "@/components/EditorDependencias";
import { EditorExcecoesAcumulo } from "@/components/EditorExcecoesAcumulo";
import { EditorGruposFamiliares } from "@/components/EditorGruposFamiliares";
import { ListaSexoLeitura } from "@/components/ListaSexoLeitura";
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
      <h1 className="text-[28px] leading-tight">Cadastros de apoio</h1>
      <p role="note" className="flex items-start gap-2.5 rounded-controle border-2 border-marca bg-marca-clara p-3 text-base font-medium text-marca">
        <Icone nome="informacao" tamanho={22} className="mt-px" />
        <span>Visível apenas a líderes e administradores. Esses dados só são usados para montar as escalas.</span>
      </p>
      {!ministerio.ativo ? (
        <MensagemInfo texto="Ministério desativado: não é possível alterar os cadastros." />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start">
          <section aria-labelledby="titulo-sexo" className="flex flex-col gap-3">
            <h2 id="titulo-sexo" className="text-xl">Sexo dos participantes</h2>
            <p className="text-base text-tinta-suave">
              O sexo é informado pela própria pessoa (no cadastro ou em Minha conta) e usado somente para formar dois vocais femininos e um
              masculino. Quem ainda não informou: peça que preencha em Minha conta.
            </p>
            <ListaSexoLeitura participantes={dados.participantes} />
          </section>
          <section aria-labelledby="titulo-grupos" className="flex flex-col gap-3">
            <h2 id="titulo-grupos" className="text-xl">Grupos familiares</h2>
            <EditorGruposFamiliares ministerioId={ministerio.id} grupos={dados.grupos} participantes={dados.participantes} />
          </section>
          <section aria-labelledby="titulo-dependencias" className="flex flex-col gap-3">
            <h2 id="titulo-dependencias" className="text-xl">Dependências entre pessoas</h2>
            <EditorDependencias ministerioId={ministerio.id} dependencias={dados.dependencias} participantes={dados.participantes} />
          </section>
          <section aria-labelledby="titulo-excecoes" className="flex flex-col gap-3">
            <h2 id="titulo-excecoes" className="text-xl">Exceções de acúmulo</h2>
            <EditorExcecoesAcumulo ministerioId={ministerio.id} excecoes={dados.excecoes} participantes={dados.participantes} funcoes={dados.funcoes} />
          </section>
        </div>
      )}
    </>
  );
}
