// Um item da lista pública: UM ÚNICO LINK (alvo grande) para o informativo completo, com título, data de
// publicação, trecho e miniatura. Sem selos (nada de "Novo", "Fixado", ministério ou "Público"), sem autor.
import Link from "next/link";
import { MiniaturaInformativo } from "@/components/MiniaturaInformativo";
import { formatarDataInformativo } from "@/lib/informativos/datas";
import type { ItemPublico } from "@/lib/informativos/publicas";
import { gerarTrecho } from "@/lib/informativos/texto";
import { CAMINHO_PUBLICO, caminhoInformativoPublico } from "@/lib/informativos/url-publica";

export function ItemInformativoPublico({ item }: { item: ItemPublico }) {
  const trecho = gerarTrecho(item.trecho);
  return (
    <Link
      href={caminhoInformativoPublico(item.id)}
      className="flex min-h-14 gap-3 rounded-lg border border-slate-400 p-4 hover:bg-slate-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words text-lg font-semibold text-blue-950">{item.titulo}</span>
        <span className="text-sm text-slate-700">Publicado em {formatarDataInformativo(item.publicado_em)}</span>
        {trecho && <span className="break-words text-base text-slate-800">{trecho}</span>}
      </span>
      {item.imagem_alt && (
        <MiniaturaInformativo id={item.id} versao={item.imagem_versao} alt={item.imagem_alt} base={CAMINHO_PUBLICO} />
      )}
    </Link>
  );
}
