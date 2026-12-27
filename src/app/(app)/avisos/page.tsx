import type { Metadata } from "next";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
import { FiltroAvisos } from "@/components/FiltroAvisos";
import { ItemAviso } from "@/components/ItemAviso";
import { LinkArquivados } from "@/components/LinkArquivados";
import { RodapeDaArea } from "@/components/RodapeDaArea";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarAvisos, listarMinisteriosDoFiltro } from "@/lib/avisos/consultas";
import { LIMITE_PADRAO, lerFiltrosDaLista } from "@/lib/avisos/validacao";
import { GradeDeCartoes } from "@/components/padroes/GradeDeCartoes";

export const metadata: Metadata = { title: "Avisos" };

// Lista principal (RF-029 a RF-031): publicados e não arquivados que a pessoa pode ler, fixados no topo.
// QUEM pode ler cada um é decidido pelo banco; esta tela só lista o que ele devolve.
export default async function PaginaAvisos({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; limite?: string }>;
}) {
  const perfil = await exigirAcesso("/avisos");
  const { filtro, limite } = lerFiltrosDaLista(await searchParams);
  const [pagina, ministerios] = await Promise.all([
    listarAvisos({ filtro, limite }),
    listarMinisteriosDoFiltro(),
  ]);

  const vazio =
    filtro.tipo === "gerais"
      ? "Nenhum aviso geral no momento."
      : filtro.tipo === "ministerio"
        ? "Nenhum aviso deste ministério no momento."
        : "Nenhum aviso no momento.";
  const parametroFiltro = filtro.tipo === "gerais" ? "f=gerais&" : filtro.tipo === "ministerio" ? `f=${filtro.id}&` : "";

  return (
    <>
      <h1 className="text-[28px] leading-tight">Avisos</h1>
      <FiltroAvisos base="/avisos" filtro={filtro} ministerios={ministerios} />
      {pagina.itens.length === 0 ? (
        <EstadoVazio
          icone="avisos"
          titulo={vazio}
          texto="Quando houver um aviso novo para você, ele aparece aqui."
          acao={
            filtro.tipo !== "todos" ? (
              <Link href="/avisos" className={classesBotao("secundario")}>
                Ver todos os avisos
              </Link>
            ) : undefined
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
          href={`/avisos?${parametroFiltro}limite=${limite + LIMITE_PADRAO}`}
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Mostrar mais
        </Link>
      )}
      <RodapeDaArea area="igreja" rota="/avisos" contexto={{ papel: perfil.papel, lidera: perfil.lidera }}>
        <LinkArquivados area="avisos" />
      </RodapeDaArea>
    </>
  );
}
