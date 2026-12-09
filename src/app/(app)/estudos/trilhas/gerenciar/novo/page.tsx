import type { Metadata } from "next";
import Link from "next/link";
import { FormularioTrilha } from "@/components/FormularioTrilha";
import { classesBotao } from "@/components/estilos-botao";
import { Pagina } from "@/components/padroes/Pagina";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarEscoposParaTrilha, listarEstudosParaTrilha } from "@/lib/trilhas/consultas";

export const metadata: Metadata = { title: "Nova trilha" };

// Nova trilha (feature 019, RF-001): primeiro o escopo (igreja ou um ministério que a pessoa gerencia, e o escopo não muda depois), depois o formulário com os
// estudos PUBLICADOS que cabem nele. O banco confere tudo de novo ao salvar.
export default async function PaginaNovaTrilha({ searchParams }: { searchParams: Promise<{ escopo?: string }> }) {
  const perfil = await exigirAcesso("/estudos/trilhas/gerenciar");
  const { escopo } = await searchParams;
  const ministerios = await listarEscoposParaTrilha();
  const opcoes = [...(perfil.papel === "administrador" ? [{ id: "geral", nome: "Da igreja (todos)" }] : []), ...ministerios];
  const escolhido = opcoes.find((o) => o.id === escopo);

  if (!escolhido) {
    return (
      <Pagina variante="estreita">
        <h1 className="text-2xl font-bold">Nova trilha</h1>
        {opcoes.length === 0 ? (
          <p className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800">Você não gerencia nenhum escopo ativo para criar trilhas.</p>
        ) : (
          <form method="get" className="flex flex-col gap-3">
            <fieldset className="flex flex-col gap-2">
              <legend className="text-lg font-semibold text-slate-900">Para quem é a trilha?</legend>
              <p className="text-sm text-slate-700">O escopo não muda depois de criada. Uma trilha da igreja só aceita estudos da igreja; uma de ministério aceita os da igreja e os do ministério.</p>
              {opcoes.map((o, i) => (
                <label key={o.id} className="flex min-h-12 items-center gap-3 rounded-lg border border-slate-400 px-3 text-base text-slate-900">
                  <input type="radio" name="escopo" value={o.id} defaultChecked={i === 0} className="size-5" />
                  {o.nome}
                </label>
              ))}
            </fieldset>
            <button type="submit" className={classesBotao("primario")}>
              Continuar
            </button>
          </form>
        )}
      </Pagina>
    );
  }

  const estudos = await listarEstudosParaTrilha(escolhido.id === "geral" ? null : escolhido.id);
  return (
    <Pagina variante="estreita">
      <h1 className="text-2xl font-bold">Nova trilha</h1>
      <FormularioTrilha key={escolhido.id} modo="criar" escopo={escolhido.id} escopoNome={escolhido.nome} situacao="rascunho" inicial={{ nome: "", descricao: "", passos: [] }} estudos={estudos} />
      <Link href="/estudos/trilhas/gerenciar" className="text-lg font-semibold text-blue-900 underline">
        Voltar à gestão de trilhas
      </Link>
    </Pagina>
  );
}
