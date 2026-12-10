import type { Metadata } from "next";
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { FormularioEvento } from "@/components/FormularioEvento";
import { exigirAcesso } from "@/lib/auth/sessao";
import { ministeriosGerenciaveis } from "@/lib/agenda/consultas";

export const metadata: Metadata = { title: "Novo evento" };

// Quem chega aqui é administrador ou líder (a rota exige). Os ministérios oferecidos vêm do BANCO: todos para o administrador (mais "Igreja toda"),
// só os que lidera para o líder. O banco confere de novo ao gravar.
export default async function PaginaNovoEvento() {
  await exigirAcesso("/agenda/gerenciar/novo");
  const { ministerios, igrejaToda } = await ministeriosGerenciaveis();
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-[28px] leading-tight">Novo evento</h1>
      {ministerios.length === 0 && !igrejaToda ? (
        <>
          <p className="text-base text-tinta-suave">Você não lidera um ministério ativo para criar eventos.</p>
          <Link href="/agenda" className={`${classesBotao("primario")} sm:!w-auto sm:self-start sm:px-8`}>
            Voltar à agenda
          </Link>
        </>
      ) : (
        <FormularioEvento modo="criar" ministerios={ministerios} igrejaToda={igrejaToda} />
      )}
    </section>
  );
}
