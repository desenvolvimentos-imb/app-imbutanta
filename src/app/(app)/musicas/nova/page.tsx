import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormularioMusica } from "@/components/cultos/FormularioMusica";
import { exigirAcesso } from "@/lib/auth/sessao";
import { cuidoDasMusicas } from "@/lib/musicas/consultas";

export const metadata: Metadata = { title: "Nova música" };

export default async function PaginaNovaMusica() {
  await exigirAcesso("/agenda");
  if (!(await cuidoDasMusicas())) notFound();
  return (
    <>
      <h1 className="text-[28px] leading-tight">Nova música</h1>
      <FormularioMusica />
    </>
  );
}
