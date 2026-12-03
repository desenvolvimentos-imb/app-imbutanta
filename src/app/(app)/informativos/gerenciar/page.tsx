import type { Metadata } from "next";
import Link from "next/link";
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

const SITUACAO = {
  rascunho: { texto: "Rascunho", classe: "border-slate-700 bg-slate-100 text-slate-900", icone: "✎" },
  publicado: { texto: "Publicado", classe: "border-green-800 bg-green-50 text-green-950", icone: "✔" },
  arquivado: { texto: "Arquivado", classe: "border-amber-800 bg-amber-50 text-amber-950", icone: "▣" },
} as const;

const SELO = "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-sm font-semibold";

function dataDeReferencia(item: ItemDaGestao): string {
  if (item.publicado_em) return `Publicado em ${formatarDataInformativo(item.publicado_em)}`;
  return `Criado em ${formatarDataInformativo(item.criado_em)}`;
}

// A lista de gestão (RF-021 a RF-024): o que a pessoa GERE, inclusive rascunhos. O banco só devolve o que
// ela pode gerir (administrador: tudo; líder: os dos ministérios que lidera; os demais: nada).
export default async function PaginaGerenciarInformativos({
  searchParams,
}: {
  searchParams: Promise<{ escopo?: string; situacao?: string; limite?: string; aviso?: string }>;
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
      <h1 className="text-2xl font-bold">Gerenciar informativos</h1>
      <MensagemInfo texto={busca.aviso === "excluido" ? "Informativo excluído." : undefined} />
      <Link href="/informativos/gerenciar/novo" className={classesBotao("primario")}>
        Novo informativo
      </Link>
      <FiltroGestao escopo={escopo} situacao={situacao} ministerios={ministerios} podeGeral={perfil.papel === "administrador"} />

      {pagina.itens.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800">
          {escopo.tipo === "todos" && !situacao
            ? "Você ainda não tem informativos para gerenciar."
            : "Nenhum informativo com estes filtros."}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {pagina.itens.map((item) => {
            const s = SITUACAO[item.situacao_efetiva];
            const vencida = item.validade !== null && item.validade < hoje;
            return (
              <li key={item.id} className="flex flex-col gap-3 rounded-lg border border-slate-400 p-4" data-testid="item-gestao">
                <div className="flex flex-col gap-2">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`${SELO} ${s.classe}`}>
                      <span aria-hidden="true">{s.icone}</span>
                      {s.texto}
                    </span>
                    <span className={`${SELO} border-blue-900 bg-blue-50 text-blue-950`}>{item.ministerio_nome ?? "Geral"}</span>
                    {item.fixado && <span className={`${SELO} border-slate-700 bg-slate-100 text-slate-900`}>Fixado</span>}
                    {item.publico && item.ministerio_id === null && (
                      <span className={`${SELO} border-purple-900 bg-purple-50 text-purple-950`}>Público</span>
                    )}
                  </span>
                  <span className="break-words text-lg font-semibold text-blue-950">{item.titulo}</span>
                  <span className="text-sm text-slate-700">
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
          className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Mostrar mais
        </Link>
      )}
    </>
  );
}
