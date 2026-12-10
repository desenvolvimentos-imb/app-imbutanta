import type { Metadata } from "next";
import Link from "next/link";
import { FormularioTrilha } from "@/components/FormularioTrilha";
import { classesBotao } from "@/components/estilos-botao";
import { Opcao } from "@/components/base/Opcao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { CLASSES_DICA } from "@/components/estilos-campo";
import { BarraDeAcao } from "@/components/padroes/BarraDeAcao";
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
        <h1 className="text-[28px] leading-tight">Nova trilha</h1>
        {opcoes.length === 0 ? (
          <EstadoVazio icone="livro" titulo="Você não gerencia nenhum escopo ativo para criar trilhas." tom="atencao" />
        ) : (
          <form method="get" className="flex flex-col gap-3">
            <fieldset className="flex flex-col gap-2">
              <legend className="font-titulo text-lg font-extrabold text-tinta">Para quem é a trilha?</legend>
              <p className={CLASSES_DICA}>O escopo não muda depois de criada. Uma trilha da igreja só aceita estudos da igreja; uma de ministério aceita os da igreja e os do ministério.</p>
              {opcoes.map((o, i) => (
                <Opcao key={o.id} tipo="radio" name="escopo" value={o.id} defaultChecked={i === 0} rotulo={o.nome} />
              ))}
            </fieldset>
            <BarraDeAcao>
              <button type="submit" className={classesBotao("primario", "formulario")}>
                Continuar
              </button>
            </BarraDeAcao>
          </form>
        )}
      </Pagina>
    );
  }

  const estudos = await listarEstudosParaTrilha(escolhido.id === "geral" ? null : escolhido.id);
  return (
    <Pagina variante="estreita">
      <h1 className="text-[28px] leading-tight">Nova trilha</h1>
      <FormularioTrilha key={escolhido.id} modo="criar" escopo={escolhido.id} escopoNome={escolhido.nome} situacao="rascunho" inicial={{ nome: "", descricao: "", passos: [] }} estudos={estudos} />
      <Link href="/estudos/trilhas/gerenciar" className={`${classesBotao("link")} w-fit font-bold`}>
        Voltar à gestão de trilhas
      </Link>
    </Pagina>
  );
}
