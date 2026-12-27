import type { Metadata } from "next";
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta, type TomEtiqueta } from "@/components/base/Etiqueta";
import type { NomeDoIcone } from "@/components/base/Icone";
import { AcoesEstudo } from "@/components/AcoesEstudo";
import { FiltroGestao } from "@/components/FiltroGestao";
import { MensagemInfo } from "@/components/MensagemErro";
import { SeletorDeGestao } from "@/components/SeletorDeGestao";
import { classesBotao } from "@/components/estilos-botao";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarEstudosGestao, listarMinisteriosParaEstudo } from "@/lib/estudos/consultas";
import { ALERTAS_ESTUDO } from "@/lib/estudos/alertas";
import { formatarDataEstudo } from "@/lib/estudos/datas";
import { LIMITE_PADRAO, lerFiltrosDaGestao } from "@/lib/estudos/validacao";

export const metadata: Metadata = { title: "Gerenciar estudos" };

const SITUACAO: Record<string, { texto: string; tom: TomEtiqueta; icone: NomeDoIcone }> = {
  rascunho: { texto: "Rascunho", tom: "neutra", icone: "informacao" },
  publicado: { texto: "Publicado", tom: "sucesso", icone: "confirmar" },
  arquivado: { texto: "Arquivado", tom: "atencao", icone: "relogio" },
};

// A lista de gestão: o que a pessoa GERE, inclusive rascunhos e arquivados. O banco só devolve o que ela pode gerir
// (administrador: tudo; líder: os dos ministérios que lidera; os demais: nada, e a rota já os leva ao início).
export default async function PaginaGerenciarEstudos({
  searchParams,
}: {
  searchParams: Promise<{ escopo?: string; situacao?: string; limite?: string; alerta?: string }>;
}) {
  const perfil = await exigirAcesso("/estudos/gerenciar");
  const busca = await searchParams;
  const { escopo, situacao, limite } = lerFiltrosDaGestao(busca);
  const [pagina, ministerios] = await Promise.all([listarEstudosGestao({ escopo, situacao, limite }), listarMinisteriosParaEstudo()]);
  const ativos = new Set(ministerios.map((m) => m.id));

  const parametros = [
    escopo.tipo === "geral" ? "escopo=geral" : escopo.tipo === "ministerio" ? `escopo=${escopo.id}` : null,
    situacao ? `situacao=${situacao}` : null,
  ].filter(Boolean);

  return (
    <>
      <h1 className="text-[28px] leading-tight">Gerenciar estudos</h1>
      <SeletorDeGestao atual="estudos" />
      <MensagemInfo texto={ALERTAS_ESTUDO[busca.alerta ?? ""]} />
      <Link href="/estudos/gerenciar/novo" className={`${classesBotao("primario")} sm:!w-auto sm:self-start sm:px-8`}>
        Novo estudo
      </Link>
      <FiltroGestao
        base="/estudos/gerenciar"
        rotuloGeral="Da igreja"
        escopo={escopo}
        situacao={situacao}
        ministerios={ministerios}
        podeGeral={perfil.papel === "administrador"}
      />

      {pagina.itens.length === 0 ? (
        <EstadoVazio
          icone="livro"
          titulo={escopo.tipo === "todos" && !situacao ? "Você ainda não tem estudos para gerenciar." : "Nenhum estudo com estes filtros."}
          texto={escopo.tipo === "todos" && !situacao ? "Use o botão \"Novo estudo\" acima para criar o primeiro." : "Tente outros filtros."}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {pagina.itens.map((item) => {
            const s = SITUACAO[item.situacao];
            return (
              <li key={item.id} className={`${classesCartao("padrao")} flex flex-col gap-3 sm:p-5`} data-testid="item-gestao">
                <div className="flex flex-col gap-2">
                  <span className="flex flex-wrap items-center gap-2">
                    <Etiqueta tom={s.tom} icone={s.icone}>
                      {s.texto}
                    </Etiqueta>
                    <Etiqueta tom="neutra">{item.ministerio_nome ?? "Da igreja"}</Etiqueta>
                  </span>
                  <span className="break-words text-[17px] font-extrabold leading-snug text-tinta">{item.titulo}</span>
                  <span className="text-[13px] text-tinta-suave">
                    {item.publicado_em ? `Publicado em ${formatarDataEstudo(item.publicado_em)}` : "Nunca publicado"}
                    {item.editado_em && <> · Editado em {formatarDataEstudo(item.editado_em)}</>}
                  </span>
                </div>
                <AcoesEstudo
                  naLista
                  id={item.id}
                  titulo={item.titulo}
                  situacao={item.situacao}
                  ministerioAtivo={item.ministerio_id === null || ativos.has(item.ministerio_id)}
                />
              </li>
            );
          })}
        </ul>
      )}

      {pagina.temMais && (
        <Link
          href={`/estudos/gerenciar?${[...parametros, `limite=${limite + LIMITE_PADRAO}`].join("&")}`}
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Carregar mais
        </Link>
      )}
    </>
  );
}
