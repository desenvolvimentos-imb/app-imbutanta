import type { Metadata } from "next";
import Link from "next/link";
import { FormularioInformativo, type OpcaoDeEscopo } from "@/components/FormularioInformativo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { ministeriosParaCriar } from "@/lib/informativos/consultas";

export const metadata: Metadata = { title: "Novo informativo" };

// Quem chega aqui é administrador ou líder (a rota exige). O escopo oferecido vem do BANCO: todos os
// ministérios ativos para o administrador (mais "Geral"), só os que lidera para o líder. O banco confere de novo.
export default async function PaginaNovoInformativo() {
  const perfil = await exigirAcesso("/informativos/gerenciar/novo");
  const ministerios = await ministeriosParaCriar();
  const escopos: OpcaoDeEscopo[] = [
    ...(perfil.papel === "administrador" ? [{ valor: "geral", nome: "Geral (toda a igreja)" }] : []),
    ...ministerios.map((m) => ({ valor: m.id, nome: m.nome })),
  ];

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-blue-950">Novo informativo</h1>
      {escopos.length === 0 ? (
        <>
          <p className="text-lg text-slate-800">Você não tem um ministério ativo para criar informativos.</p>
          <Link href="/inicio" className="text-lg font-semibold text-blue-900 underline">
            Voltar ao início
          </Link>
        </>
      ) : (
        <>
          <p className="text-base text-slate-800">O informativo nasce como rascunho: só você e quem gerencia o veem até você publicar.</p>
          <FormularioInformativo modo="criar" escopos={escopos} administrador={perfil.papel === "administrador"} />
        </>
      )}
    </section>
  );
}
