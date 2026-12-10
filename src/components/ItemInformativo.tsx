// Um item da lista de informativos: UM ÚNICO LINK (alvo grande) para o informativo completo, com selos,
// título, data de publicação, trecho e miniatura (RF-029, RF-031). Cartão do guia (3.5): etiqueta do ministério e
// data em cima, título em destaque e a prévia do texto embaixo.
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { MiniaturaInformativo } from "@/components/MiniaturaInformativo";
import { SelosInformativo } from "@/components/SelosInformativo";
import type { ItemDaLista } from "@/lib/informativos/consultas";
import { formatarDataInformativo } from "@/lib/informativos/datas";
import { gerarTrecho } from "@/lib/informativos/texto";

const CLASSES = `${classesCartao("padrao")} flex h-full min-h-14 gap-3 sm:p-5`;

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
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <SelosInformativo ministerioNome={item.ministerio_nome} fixado={item.fixado} novo={item.novo} />
          {item.publicado_em && (
            <span className="text-[13px] text-tinta-suave">Publicado em {formatarDataInformativo(item.publicado_em)}</span>
          )}
        </span>
        <span className="break-words text-[17px] font-extrabold leading-snug text-tinta">{item.titulo}</span>
        {!compacto && trecho && <span className="break-words text-[15px] leading-5 text-tinta-suave">{trecho}</span>}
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
      className={`${CLASSES} hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca`}
    >
      {conteudo}
    </Link>
  );
}
