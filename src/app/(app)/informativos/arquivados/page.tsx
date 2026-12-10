import type { Metadata } from "next";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
import { FiltroInformativos } from "@/components/FiltroInformativos";
import { ItemInformativo } from "@/components/ItemInformativo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarInformativos, listarMinisteriosDosArquivados } from "@/lib/informativos/consultas";
import { LIMITE_PADRAO, lerFiltrosDaLista } from "@/lib/informativos/validacao";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Informativos arquivados" };

// Seção "Arquivados" (RF-033): só o que a pessoa leria se estivesse publicado, do mais recente para o mais
// antigo. Um informativo vai para cá ao ser arquivado, ao vencer a validade ou quando o ministério é desativado.
export default async function PaginaArquivados({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; limite?: string }>;
}) {
  await exigirAcesso("/informativos");
  const { filtro, limite } = lerFiltrosDaLista(await searchParams);
  const [pagina, ministerios] = await Promise.all([
    listarInformativos({ filtro, limite, arquivados: true }),
    listarMinisteriosDosArquivados(),
  ]);

  const vazio =
    filtro.tipo === "gerais"
      ? "Nenhum informativo geral arquivado."
      : filtro.tipo === "ministerio"
        ? "Nenhum informativo arquivado deste ministério."
        : "Nenhum informativo arquivado.";
  const parametroFiltro = filtro.tipo === "gerais" ? "f=gerais&" : filtro.tipo === "ministerio" ? `f=${filtro.id}&` : "";

  return (
    <>
      <h1 className="text-[28px] leading-tight">Informativos arquivados</h1>
      <FiltroInformativos base="/informativos/arquivados" filtro={filtro} ministerios={ministerios} />
      {pagina.itens.length === 0 ? (
        <EstadoVazio
          icone="informativos"
          titulo={vazio}
          texto="Os informativos que vencem ou são arquivados passam a aparecer aqui."
          acao={
            <Link href="/informativos" className={classesBotao("secundario")}>
              Ver informativos atuais
            </Link>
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
          href={`/informativos/arquivados?${parametroFiltro}limite=${limite + LIMITE_PADRAO}`}
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Mostrar mais
        </Link>
      )}
    </>
  );
}
