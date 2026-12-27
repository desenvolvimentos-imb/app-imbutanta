import type { Metadata } from "next";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { BuscaComFiltros } from "@/components/BuscaComFiltros";
import { BuscaEstudos } from "@/components/BuscaEstudos";
import { classesBotao } from "@/components/estilos-botao";
import { FiltroEstudos } from "@/components/FiltroEstudos";
import { ItemEstudo } from "@/components/ItemEstudo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarEstudos, listarMinisteriosDosArquivados } from "@/lib/estudos/consultas";
import { LIMITE_PADRAO, lerFiltrosDaLista } from "@/lib/estudos/validacao";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Estudos arquivados" };

// Seção "Arquivados": só o que a pessoa leria se estivesse publicado, do mais recente para o mais antigo, com a mesma busca,
// os mesmos filtros e a mesma paginação da lista principal. Um estudo vai para cá ao ser arquivado ou quando o ministério é
// desativado. QUEM pode ler cada um é decidido pelo banco; esta tela só lista o que ele devolve.
export default async function PaginaEstudosArquivados({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; q?: string; limite?: string }>;
}) {
  await exigirAcesso("/estudos");
  const { filtro, busca, limite } = lerFiltrosDaLista(await searchParams);
  const [pagina, ministerios] = await Promise.all([
    listarEstudos({ filtro, busca, limite, arquivados: true }),
    listarMinisteriosDosArquivados(),
  ]);

  const vazio = busca
    ? "Nenhum estudo arquivado encontrado para esta busca."
    : filtro.tipo === "igreja"
      ? "Nenhum estudo da igreja arquivado."
      : filtro.tipo === "ministerio"
        ? "Nenhum estudo arquivado deste ministério."
        : "Nenhum estudo arquivado.";
  const parametros = new URLSearchParams();
  if (filtro.tipo === "igreja") parametros.set("f", "igreja");
  if (filtro.tipo === "ministerio") parametros.set("f", filtro.id);
  if (busca) parametros.set("q", busca);
  parametros.set("limite", String(limite + LIMITE_PADRAO));

  return (
    <>
      <h1 className="text-[28px] leading-tight">Estudos arquivados</h1>
      <BuscaComFiltros busca={<BuscaEstudos base="/estudos/arquivados" filtro={filtro} busca={busca} />} ativos={filtro.tipo !== "todos" ? 1 : 0}>
        <FiltroEstudos base="/estudos/arquivados" filtro={filtro} ministerios={ministerios} busca={busca} />
      </BuscaComFiltros>
      {pagina.itens.length === 0 ? (
        <EstadoVazio
          icone="livro"
          titulo={vazio}
          texto="Os estudos que são arquivados passam a aparecer aqui."
          acao={
            <Link href="/estudos" className={classesBotao("secundario")}>
              Ver estudos atuais
            </Link>
          }
        />
      ) : (
        <GradeDeCartoes linhasNoCelular>
          {pagina.itens.map((item) => (
            <li key={item.id}>
              <ItemEstudo item={item} />
            </li>
          ))}
        </GradeDeCartoes>
      )}
      {pagina.temMais && (
        <Link
          href={`/estudos/arquivados?${parametros.toString()}`}
          scroll={false}
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Carregar mais
        </Link>
      )}
    </>
  );
}
