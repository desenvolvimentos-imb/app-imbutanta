// Um item da lista pública: UM ÚNICO LINK (alvo grande) para o informativo completo, com título, data de
// publicação, trecho e miniatura. Sem selos (nada de "Novo", "Fixado", ministério ou "Público"), sem autor.
// O título vem primeiro no texto do cartão (a ordem de leitura e os testes contam com isso).
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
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
      className={`${classesCartao("padrao")} flex h-full min-h-14 gap-3 hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca sm:p-5`}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="break-words text-[17px] font-extrabold leading-snug text-tinta">{item.titulo}</span>
        <span className="text-[13px] text-tinta-suave">Publicado em {formatarDataInformativo(item.publicado_em)}</span>
        {trecho && <span className="break-words text-[15px] leading-5 text-tinta-suave">{trecho}</span>}
      </span>
      {item.imagem_alt && (
        <MiniaturaInformativo id={item.id} versao={item.imagem_versao} alt={item.imagem_alt} base={CAMINHO_PUBLICO} />
      )}
    </Link>
  );
}
