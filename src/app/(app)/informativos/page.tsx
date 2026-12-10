import type { Metadata } from "next";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
import { FiltroInformativos } from "@/components/FiltroInformativos";
import { ItemInformativo } from "@/components/ItemInformativo";
import { LinkArquivados } from "@/components/LinkArquivados";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarInformativos, listarMinisteriosDoFiltro } from "@/lib/informativos/consultas";
import { LIMITE_PADRAO, lerFiltrosDaLista } from "@/lib/informativos/validacao";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Informativos" };

// Lista principal (RF-029 a RF-031): publicados e não arquivados que a pessoa pode ler, fixados no topo.
// QUEM pode ler cada um é decidido pelo banco; esta tela só lista o que ele devolve.
export default async function PaginaInformativos({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; limite?: string }>;
}) {
  await exigirAcesso("/informativos");
  const { filtro, limite } = lerFiltrosDaLista(await searchParams);
  const [pagina, ministerios] = await Promise.all([
    listarInformativos({ filtro, limite }),
    listarMinisteriosDoFiltro(),
  ]);

  const vazio =
    filtro.tipo === "gerais"
      ? "Nenhum informativo geral no momento."
      : filtro.tipo === "ministerio"
        ? "Nenhum informativo deste ministério no momento."
        : "Nenhum informativo no momento.";
  const parametroFiltro = filtro.tipo === "gerais" ? "f=gerais&" : filtro.tipo === "ministerio" ? `f=${filtro.id}&` : "";

  return (
    <>
      <h1 className="text-[28px] leading-tight">Informativos</h1>
      <FiltroInformativos base="/informativos" filtro={filtro} ministerios={ministerios} />
      {pagina.itens.length === 0 ? (
        <EstadoVazio
          icone="informativos"
          titulo={vazio}
          texto="Quando houver um aviso novo para você, ele aparece aqui."
          acao={
            filtro.tipo !== "todos" ? (
              <Link href="/informativos" className={classesBotao("secundario")}>
                Ver todos os informativos
              </Link>
            ) : undefined
          }
        />
      ) : (
        <GradeDeCartoes>
          {pagina.itens.map((item) => (
            <li key={item.id}>
              <ItemInformativo item={item} />
            </li>
          ))}
        </GradeDeCartoes>
      )}
      {pagina.temMais && (
        <Link
          href={`/informativos?${parametroFiltro}limite=${limite + LIMITE_PADRAO}`}
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Mostrar mais
        </Link>
      )}
      <LinkArquivados area="informativos" />
    </>
  );
}
