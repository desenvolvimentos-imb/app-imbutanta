import type { Metadata } from "next";
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { Etiqueta, type TomEtiqueta } from "@/components/base/Etiqueta";
import type { NomeDoIcone } from "@/components/base/Icone";
import { AcoesInformativo } from "@/components/AcoesInformativo";
import { CopiarLinkPublico } from "@/components/CopiarLinkPublico";
import { FiltroGestao } from "@/components/FiltroGestao";
import { MensagemInfo } from "@/components/MensagemErro";
import { classesBotao } from "@/components/estilos-botao";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarGestao, ministeriosParaCriar, type ItemDaGestao } from "@/lib/informativos/consultas";
import { diaEmSaoPaulo, formatarDataInformativo } from "@/lib/informativos/datas";
import { LIMITE_PADRAO, lerFiltrosDaGestao } from "@/lib/informativos/validacao";

export const metadata: Metadata = { title: "Gerenciar informativos" };

const SITUACAO: Record<string, { texto: string; tom: TomEtiqueta; icone: NomeDoIcone }> = {
  rascunho: { texto: "Rascunho", tom: "neutra", icone: "informacao" },
  publicado: { texto: "Publicado", tom: "sucesso", icone: "confirmar" },
  arquivado: { texto: "Arquivado", tom: "atencao", icone: "relogio" },
};

function dataDeReferencia(item: ItemDaGestao): string {
  if (item.publicado_em) return `Publicado em ${formatarDataInformativo(item.publicado_em)}`;
  return `Criado em ${formatarDataInformativo(item.criado_em)}`;
}

// A lista de gestão (RF-021 a RF-024): o que a pessoa GERE, inclusive rascunhos. O banco só devolve o que
// ela pode gerir (administrador: tudo; líder: os dos ministérios que lidera; os demais: nada).
export default async function PaginaGerenciarInformativos({
  searchParams,
}: {
  searchParams: Promise<{ escopo?: string; situacao?: string; limite?: string; alerta?: string }>;
}) {
  const perfil = await exigirAcesso("/informativos/gerenciar");
  const busca = await searchParams;
  const { escopo, situacao, limite } = lerFiltrosDaGestao(busca);
  const [pagina, ministerios] = await Promise.all([
    listarGestao({ escopo, situacao, limite }),
    ministeriosParaCriar(),
  ]);
  const ativos = new Set(ministerios.map((m) => m.id));
  const hoje = diaEmSaoPaulo(new Date());

  const parametros = [
    escopo.tipo === "geral" ? "escopo=geral" : escopo.tipo === "ministerio" ? `escopo=${escopo.id}` : null,
    situacao ? `situacao=${situacao}` : null,
  ].filter(Boolean);

  return (
    <>
      <h1 className="text-[28px] leading-tight">Gerenciar informativos</h1>
      <MensagemInfo texto={busca.alerta === "excluido" ? "Informativo excluído." : undefined} />
      <Link href="/informativos/gerenciar/novo" className={`${classesBotao("primario")} sm:!w-auto sm:self-start sm:px-8`}>
        Novo informativo
      </Link>
      <FiltroGestao escopo={escopo} situacao={situacao} ministerios={ministerios} podeGeral={perfil.papel === "administrador"} />

      {pagina.itens.length === 0 ? (
        <EstadoVazio
          icone="informativos"
          titulo={
            escopo.tipo === "todos" && !situacao
              ? "Você ainda não tem informativos para gerenciar."
              : "Nenhum informativo com estes filtros."
          }
          texto={escopo.tipo === "todos" && !situacao ? "Use o botão \"Novo informativo\" acima para criar o primeiro." : "Tente outros filtros."}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {pagina.itens.map((item) => {
            const s = SITUACAO[item.situacao_efetiva];
            const vencida = item.validade !== null && item.validade < hoje;
            return (
              <li key={item.id} className={`${classesCartao("padrao")} flex flex-col gap-3 sm:p-5`} data-testid="item-gestao">
                <div className="flex flex-col gap-2">
                  <span className="flex flex-wrap items-center gap-2">
                    <Etiqueta tom={s.tom} icone={s.icone}>
                      {s.texto}
                    </Etiqueta>
                    <Etiqueta tom="neutra">{item.ministerio_nome ?? "Geral"}</Etiqueta>
                    {item.fixado && <Etiqueta tom="neutra">Fixado</Etiqueta>}
                    {item.publico && item.ministerio_id === null && <Etiqueta tom="sucesso">Público</Etiqueta>}
                  </span>
                  <span className="break-words text-[17px] font-extrabold leading-snug text-tinta">{item.titulo}</span>
                  <span className="text-[13px] text-tinta-suave">
                    {dataDeReferencia(item)}
                    {item.validade && <> · Validade até {formatarDataInformativo(item.validade)}</>}
                  </span>
                </div>
                <AcoesInformativo
                  id={item.id}
                  titulo={item.titulo}
                  situacao={item.situacao_efetiva}
                  validadeVencida={vencida}
                  ministerioAtivo={item.ministerio_id === null || ativos.has(item.ministerio_id)}
                />
                {/* Só o administrador, e só o que de fato está na página pública agora (geral + público + publicado e no prazo). */}
                {perfil.papel === "administrador" &&
                  item.ministerio_id === null &&
                  item.publico &&
                  item.situacao_efetiva === "publicado" && <CopiarLinkPublico id={item.id} titulo={item.titulo} />}
              </li>
            );
          })}
        </ul>
      )}

      {pagina.temMais && (
        <Link
          href={`/informativos/gerenciar?${[...parametros, `limite=${limite + LIMITE_PADRAO}`].join("&")}`}
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Mostrar mais
        </Link>
      )}
    </>
  );
}
