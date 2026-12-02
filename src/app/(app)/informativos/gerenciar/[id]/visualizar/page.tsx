import type { Metadata } from "next";
import Link from "next/link";
import { InformativoNaoEncontrado } from "@/components/InformativoNaoEncontrado";
import { ItemInformativo } from "@/components/ItemInformativo";
import { LeituraInformativo } from "@/components/LeituraInformativo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerParaGestao, type ItemDaLista } from "@/lib/informativos/consultas";
import { diaEmSaoPaulo } from "@/lib/informativos/datas";
import { validarId } from "@/lib/informativos/validacao";

export const metadata: Metadata = { title: "Visualizar informativo" };

const MS_POR_DIA = 24 * 60 * 60 * 1000;

/** "Novo" = publicado há 7 dias ou menos, pelo dia em São Paulo (a mesma regra da visão do banco). */
function ehNovo(publicadoEm: string | null): boolean {
  if (!publicadoEm) return false;
  const dias = (Date.parse(diaEmSaoPaulo(new Date())) - Date.parse(diaEmSaoPaulo(publicadoEm))) / MS_POR_DIA;
  return dias <= 7;
}

// Como os leitores veem: o item da lista e a leitura completa, com os MESMOS componentes. Lê pela função de
// gestão, que serve também rascunhos, e nunca publica nada.
export default async function PaginaVisualizarInformativo({ params }: { params: Promise<{ id: string }> }) {
  await exigirAcesso("/informativos/gerenciar");
  const { id } = await params;
  const valido = validarId(id);
  const informativo = valido.ok ? await lerParaGestao(valido.valor) : null;
  if (!informativo) return <InformativoNaoEncontrado />;

  const item: ItemDaLista = {
    ...informativo,
    trecho: informativo.texto.slice(0, 400),
    novo: ehNovo(informativo.publicado_em),
  };
  const naoPublicado = informativo.situacao_efetiva !== "publicado";

  return (
    <section className="flex flex-col gap-6">
      <p
        role="status"
        className="rounded-lg border border-amber-800 bg-amber-50 p-3 text-base text-amber-950"
        data-testid="faixa-visualizacao"
      >
        {naoPublicado
          ? "Visualização: os leitores ainda não veem este informativo."
          : "Visualização: é assim que os leitores veem este informativo."}
      </p>
      <Link
        href={`/informativos/gerenciar/${informativo.id}`}
        className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      >
        Voltar a editar
      </Link>

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-slate-900">Na lista</h2>
        <ItemInformativo item={item} visualizacao />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-slate-900">Aberto</h2>
        <LeituraInformativo
          id={informativo.id}
          titulo={informativo.titulo}
          texto={informativo.texto}
          ministerioNome={informativo.ministerio_nome}
          fixado={informativo.fixado && informativo.situacao_efetiva === "publicado"}
          publicadoEm={informativo.publicado_em}
          editadoEm={informativo.editado_em}
          imagemAlt={informativo.imagem_alt}
          imagemVersao={informativo.imagem_versao}
        />
      </div>
    </section>
  );
}
