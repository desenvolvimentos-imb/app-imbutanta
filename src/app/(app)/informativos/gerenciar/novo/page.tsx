import type { Metadata } from "next";
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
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
      <h1 className="text-[28px] leading-tight">Novo informativo</h1>
      {escopos.length === 0 ? (
        <>
          <p className="text-base text-tinta-suave">Você não tem um ministério ativo para criar informativos.</p>
          <Link href="/inicio" className={`${classesBotao("primario")} sm:!w-auto sm:self-start sm:px-8`}>
            Voltar ao início
          </Link>
        </>
      ) : (
        <>
          <p className="text-base text-tinta-suave">O informativo nasce como rascunho: só você e quem gerencia o veem até você publicar.</p>
          <FormularioInformativo modo="criar" escopos={escopos} administrador={perfil.papel === "administrador"} />
        </>
      )}
    </section>
  );
}
