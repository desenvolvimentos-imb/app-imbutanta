import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormularioConfiguracaoCultos } from "@/components/FormulariosDoCulto";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerConfiguracaoDosCultos } from "@/lib/cultos/consultas";

export const metadata: Metadata = { title: "Configuração dos cultos" };

// Quais ministérios servem nos cultos e qual organiza (031, FR-001, FR-002). Só administradores; o banco devolve nulo para os demais.
export default async function PaginaConfiguracaoCultos() {
  await exigirAcesso("/agenda");
  const ministerios = await lerConfiguracaoDosCultos();
  if (ministerios === null) notFound();

  return (
    <>
      <h1 className="text-[28px] leading-tight">Configuração dos cultos</h1>
      <FormularioConfiguracaoCultos ministerios={ministerios} />
    </>
  );
}
