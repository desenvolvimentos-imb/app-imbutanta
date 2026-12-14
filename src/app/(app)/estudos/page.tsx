import type { Metadata } from "next";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { BuscaEstudos } from "@/components/BuscaEstudos";
import { classesBotao } from "@/components/estilos-botao";
import { FiltroConclusaoEstudos } from "@/components/FiltroConclusao";
import { FiltroEstudos } from "@/components/FiltroEstudos";
import { ResumoProgresso } from "@/components/ResumoProgresso";
import { ItemEstudo } from "@/components/ItemEstudo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarEstudos, listarMinisteriosDoFiltro } from "@/lib/estudos/consultas";
import { LIMITE_PADRAO, lerFiltrosDaLista } from "@/lib/estudos/validacao";
import { lerFiltroConclusao } from "@/lib/progresso/filtro";
import { lerResumoProgresso } from "@/lib/progresso/consultas";
import { LinkArquivados } from "@/components/LinkArquivados";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Estudos" };

// Lista principal (RF-014 a RF-018): estudos publicados que a pessoa pode ler, do mais recente ao mais antigo.
// QUEM pode ler cada um é decidido pelo banco; esta tela só lista o que ele devolve.
export default async function PaginaEstudos({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; q?: string; limite?: string; c?: string }>;
}) {
  await exigirAcesso("/estudos");
  const parametrosDaUrl = await searchParams;
  const { filtro, busca, limite } = lerFiltrosDaLista(parametrosDaUrl);
  const conclusao = lerFiltroConclusao(parametrosDaUrl.c);
  const [pagina, ministerios, resumo] = await Promise.all([
    listarEstudos({ filtro, busca, limite, conclusao }),
    listarMinisteriosDoFiltro(),
    // Falha ao ler o progresso nunca derruba a lista: o resumo só não aparece.
    lerResumoProgresso(),
  ]);

  const vazio = conclusao === "sim"
    ? "Você ainda não concluiu nenhum estudo desta lista."
    : conclusao === "nao"
      ? "Você não tem estudos por concluir nesta lista. Que bom!"
      : busca
    ? "Nenhum estudo encontrado para esta busca."
    : filtro.tipo === "igreja"
      ? "Nenhum estudo da igreja no momento."
      : filtro.tipo === "ministerio"
        ? "Nenhum estudo deste ministério no momento."
        : "Nenhum estudo no momento.";
  const parametros = new URLSearchParams();
  if (filtro.tipo === "igreja") parametros.set("f", "igreja");
  if (filtro.tipo === "ministerio") parametros.set("f", filtro.id);
  if (busca) parametros.set("q", busca);
  if (conclusao !== "todos") parametros.set("c", conclusao);
  parametros.set("limite", String(limite + LIMITE_PADRAO));
  // Busca ou filtro ativos: o vazio pode ser só da escolha feita, então o próximo passo é voltar à lista completa.
  const refinada = busca !== "" || filtro.tipo !== "todos" || conclusao !== "todos";
  const escopo = filtro.tipo === "igreja" ? "igreja" : filtro.tipo === "ministerio" ? filtro.id : null;

  return (
    <>
      <h1 className="text-[28px] leading-tight">Estudos</h1>
      {resumo && <ResumoProgresso variante="destaque" total={resumo.total} concluidos={resumo.concluidos} linkMeuProgresso />}
      <BuscaEstudos base="/estudos" filtro={filtro} busca={busca} conclusao={conclusao} />
      <div className="grid gap-3 lg:grid-cols-2">
        <FiltroEstudos base="/estudos" filtro={filtro} ministerios={ministerios} busca={busca} conclusao={conclusao} />
        <FiltroConclusaoEstudos base="/estudos" atual={conclusao} escopo={escopo} busca={busca} />
      </div>
      {pagina.itens.length === 0 ? (
        <EstadoVazio
          icone="livro"
          titulo={vazio}
          texto={refinada ? "Tente outra busca ou outro filtro, ou veja a lista completa." : "Quando um estudo for publicado para você, ele aparece aqui."}
          acao={
            refinada ? (
              <Link href="/estudos" className={classesBotao("secundario")}>
                Ver todos os estudos
              </Link>
            ) : undefined
          }
        />
      ) : (
        <GradeDeCartoes>
          {pagina.itens.map((item) => (
            <li key={item.id}>
              <ItemEstudo item={item} />
            </li>
          ))}
        </GradeDeCartoes>
      )}
      {pagina.temMais && (
        <Link
          href={`/estudos?${parametros.toString()}`}
          scroll={false}
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Carregar mais
        </Link>
      )}
      <LinkArquivados area="estudos" />
    </>
  );
}
