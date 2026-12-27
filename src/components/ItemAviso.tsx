// Um item da lista de avisos: UM ÚNICO LINK (alvo grande) para o aviso completo, com selos,
// título, data de publicação, trecho e miniatura (RF-029, RF-031). Cartão do guia (3.5): etiqueta do ministério e
// data em cima, título em destaque e a prévia do texto embaixo.
import Link from "next/link";
import { classesCartao, CLASSES_LINHA } from "@/components/base/Cartao";
import { MiniaturaAviso } from "@/components/MiniaturaAviso";
import { SelosAviso } from "@/components/SelosAviso";
import type { ItemDaLista } from "@/lib/avisos/consultas";
import { formatarDataAviso } from "@/lib/avisos/datas";
import { gerarTrecho } from "@/lib/avisos/texto";

const CLASSES = `${classesCartao("padrao")} flex h-full min-h-14 gap-3 sm:p-5`;

/**
 * `visualizacao`: o mesmo item, sem link, para a gestão conferir como os leitores o verão (antes de publicar).
 * `compacto`: linha com título, selos e data, sem trecho nem miniatura (o resumo da tela inicial, num cartão `CLASSES_LINHAS`).
 */
export function ItemAviso({
  item,
  visualizacao = false,
  compacto = false,
}: {
  item: ItemDaLista;
  visualizacao?: boolean;
  compacto?: boolean;
}) {
  const trecho = gerarTrecho(item.trecho);
  if (compacto) {
    return (
      <Link href={`/avisos/${item.id}`} className={CLASSES_LINHA}>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="break-words text-base font-extrabold leading-snug text-tinta">{item.titulo}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <SelosAviso ministerioNome={item.ministerio_nome} fixado={item.fixado} novo={item.novo && item.id} />
            {item.publicado_em && <span className="text-[13px] text-tinta-suave">Publicado em {formatarDataAviso(item.publicado_em)}</span>}
          </span>
        </span>
      </Link>
    );
  }
  const conteudo = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <SelosAviso ministerioNome={item.ministerio_nome} fixado={item.fixado} novo={item.novo && item.id} />
          {item.publicado_em && (
            <span className="text-[13px] text-tinta-suave">Publicado em {formatarDataAviso(item.publicado_em)}</span>
          )}
        </span>
        <span className="break-words text-[17px] font-extrabold leading-snug text-tinta">{item.titulo}</span>
        {trecho && <span className="break-words text-[15px] leading-5 text-tinta-suave">{trecho}</span>}
      </span>
      {item.imagem_alt && <MiniaturaAviso id={item.id} versao={item.imagem_versao} alt={item.imagem_alt} />}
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
      href={`/avisos/${item.id}`}
      className={`${CLASSES} hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca`}
    >
      {conteudo}
    </Link>
  );
}
