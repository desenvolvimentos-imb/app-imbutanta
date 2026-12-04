import type { Metadata } from "next";
import Link from "next/link";
import { FormularioEstudo, type OpcaoDeEscopo } from "@/components/FormularioEstudo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarMinisteriosParaEstudo } from "@/lib/estudos/consultas";
import { estadoInicial } from "@/lib/estudos/editor";

export const metadata: Metadata = { title: "Novo estudo" };

// Quem chega aqui é administrador ou líder (a rota exige). O escopo oferecido vem do BANCO: todos os ministérios
// ativos para o administrador (mais "Da igreja"), só os que lidera para o líder. O banco confere de novo ao salvar.
export default async function PaginaNovoEstudo() {
  const perfil = await exigirAcesso("/estudos/gerenciar/novo");
  const ministerios = await listarMinisteriosParaEstudo();
  const escopos: OpcaoDeEscopo[] = [
    ...(perfil.papel === "administrador" ? [{ valor: "geral", nome: "Da igreja (todos)" }] : []),
    ...ministerios.map((m) => ({ valor: m.id, nome: m.nome })),
  ];

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-blue-950">Novo estudo</h1>
      {escopos.length === 0 ? (
        <>
          <p className="text-lg text-slate-800">Você não tem um ministério ativo para criar estudos.</p>
          <Link href="/inicio" className="text-lg font-semibold text-blue-900 underline">
            Voltar ao início
          </Link>
        </>
      ) : (
        <>
          <p className="text-base text-slate-800">O estudo nasce como rascunho: só quem gerencia o vê até você publicar.</p>
          <FormularioEstudo modo="criar" escopos={escopos} inicial={estadoInicial({})} />
        </>
      )}
    </section>
  );
}
