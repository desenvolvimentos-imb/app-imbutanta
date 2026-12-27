import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { excluirModelo } from "@/app/(app)/cultos/acoes-folha";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { FormularioModelo } from "@/components/cultos/FormularioModelo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarModelos } from "@/lib/cultos/consultas";

export const metadata: Metadata = { title: "Modelo de culto" };

// Criar ("novo") ou editar um modelo de ordem do culto (032).
export default async function PaginaModelo({ params }: { params: Promise<{ modeloId: string }> }) {
  await exigirAcesso("/agenda");
  const { modeloId } = await params;
  const modelos = await listarModelos();
  const modelo = modelos?.find((m) => m.id === modeloId) ?? null;
  if (modelos === null || (!modelo && modeloId !== "novo")) notFound();
  return (
    <>
      <h1 className="text-[28px] leading-tight">{modelo ? "Editar modelo" : "Novo modelo"}</h1>
      <FormularioModelo modelo={modelo} />
      {modelo && (
        <AcaoComConfirmacao rotulo="Excluir modelo" rotuloConfirmar="Confirmar exclusão" alerta="O modelo deixa de existir. Os cultos já montados com ele não mudam." acao={excluirModeloEVoltar} campos={{ id: modelo.id }} />
      )}
    </>
  );
}

async function excluirModeloEVoltar(...args: Parameters<typeof excluirModelo>) {
  "use server";
  const { redirect } = await import("next/navigation");
  const r = await excluirModelo(...args);
  if (r.erro) return r;
  return redirect("/cultos/modelos");
}
