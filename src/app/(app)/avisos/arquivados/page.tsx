import type { Metadata } from "next";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
import { FiltroAvisos } from "@/components/FiltroAvisos";
import { ItemAviso } from "@/components/ItemAviso";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarAvisos, listarMinisteriosDosArquivados } from "@/lib/avisos/consultas";
import { LIMITE_PADRAO, lerFiltrosDaLista } from "@/lib/avisos/validacao";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Avisos arquivados" };

// Seção "Arquivados" (RF-033): só o que a pessoa leria se estivesse publicado, do mais recente para o mais
// antigo. Um aviso vai para cá ao ser arquivado, ao vencer a validade ou quando o ministério é desativado.
export default async function PaginaArquivados({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; limite?: string }>;
}) {
  await exigirAcesso("/avisos");
  const { filtro, limite } = lerFiltrosDaLista(await searchParams);
  const [pagina, ministerios] = await Promise.all([
    listarAvisos({ filtro, limite, arquivados: true }),
    listarMinisteriosDosArquivados(),
  ]);

  const vazio =
    filtro.tipo === "gerais"
      ? "Nenhum aviso geral arquivado."
      : filtro.tipo === "ministerio"
        ? "Nenhum aviso arquivado deste ministério."
        : "Nenhum aviso arquivado.";
  const parametroFiltro = filtro.tipo === "gerais" ? "f=gerais&" : filtro.tipo === "ministerio" ? `f=${filtro.id}&` : "";

  return (
    <>
      <h1 className="text-[28px] leading-tight">Avisos arquivados</h1>
      <FiltroAvisos base="/avisos/arquivados" filtro={filtro} ministerios={ministerios} />
      {pagina.itens.length === 0 ? (
        <EstadoVazio
          icone="avisos"
          titulo={vazio}
          texto="Os avisos que vencem ou são arquivados passam a aparecer aqui."
          acao={
            <Link href="/avisos" className={classesBotao("secundario")}>
              Ver avisos atuais
            </Link>
          }
        />
      ) : (
        <GradeDeCartoes>
          {pagina.itens.map((item) => (
            <li key={item.id}>
              <ItemAviso item={item} />
            </li>
          ))}
        </GradeDeCartoes>
      )}
      {pagina.temMais && (
        <Link
          href={`/avisos/arquivados?${parametroFiltro}limite=${limite + LIMITE_PADRAO}`}
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Mostrar mais
        </Link>
      )}
    </>
  );
}
