// Um item da lista de informativos: UM ÚNICO LINK (alvo grande) para o informativo completo, com selos,
// título, data de publicação, trecho e miniatura (RF-029, RF-031).
import Link from "next/link";
import { MiniaturaInformativo } from "@/components/MiniaturaInformativo";
import { SelosInformativo } from "@/components/SelosInformativo";
import type { ItemDaLista } from "@/lib/informativos/consultas";
import { formatarDataInformativo } from "@/lib/informativos/datas";
import { gerarTrecho } from "@/lib/informativos/texto";

const CLASSES = "flex min-h-14 gap-3 rounded-lg border border-slate-400 p-4";

/**
 * `visualizacao`: o mesmo item, sem link, para a gestão conferir como os leitores o verão (antes de publicar).
 * `compacto`: sem trecho nem miniatura (o resumo da tela inicial).
 */
export function ItemInformativo({
  item,
  visualizacao = false,
  compacto = false,
}: {
  item: ItemDaLista;
  visualizacao?: boolean;
  compacto?: boolean;
}) {
  const trecho = gerarTrecho(item.trecho);
  const conteudo = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <SelosInformativo ministerioNome={item.ministerio_nome} fixado={item.fixado} novo={item.novo} />
        <span className="break-words text-lg font-semibold text-blue-950">{item.titulo}</span>
        {item.publicado_em && (
          <span className="text-sm text-slate-700">Publicado em {formatarDataInformativo(item.publicado_em)}</span>
        )}
        {!compacto && trecho && <span className="break-words text-base text-slate-800">{trecho}</span>}
      </span>
      {!compacto && item.imagem_alt && <MiniaturaInformativo id={item.id} versao={item.imagem_versao} alt={item.imagem_alt} />}
    </>
  );
  if (visualizacao) {
    return (
      <div className={CLASSES} data-testid="item-visualizacao">
        {conteudo}
      </div>
    );
  }
  return (
    <Link
      href={`/informativos/${item.id}`}
      className={`${CLASSES} hover:bg-slate-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700`}
    >
      {conteudo}
    </Link>
  );
}
