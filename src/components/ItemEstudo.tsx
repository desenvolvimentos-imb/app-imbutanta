// Um item da lista de estudos: UM ÚNICO LINK (alvo grande) para o estudo completo, com capa, selos, título, resumo e
// data de publicação (RF-015, RF-016). Cartão do guia (3.5), igual ao dos avisos: etiqueta e data em cima, título em destaque.
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { MarcaConcluido } from "@/components/MarcaConcluido";
import { MiniaturaEstudo } from "@/components/MiniaturaEstudo";
import { SelosEstudo } from "@/components/SelosEstudo";
import type { EstudoLeitura } from "@/lib/estudos/consultas";
import { formatarDataEstudo } from "@/lib/estudos/datas";

const CONTEUDO = "flex h-full min-h-14 gap-3 text-tinta";
// Numa lista `GradeDeCartoes linhasNoCelular`: linha abaixo de 640 px, cartão a partir daí.
const LINHA_OU_CARTAO = `${CONTEUDO} px-4 py-3 hover:bg-fundo focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-marca sm:rounded-cartao sm:border sm:border-borda sm:bg-superficie sm:p-5 sm:focus-visible:outline-offset-2`;

/** `visualizacao`: o mesmo item, sem link, para a gestão conferir como os leitores o verão (antes de publicar). */
export function ItemEstudo({ item, visualizacao = false, dataConclusao = false }: { item: EstudoLeitura; visualizacao?: boolean; /** Mostra "Concluído em {data}" (a tela Meu progresso). */ dataConclusao?: boolean }) {
  const conteudo = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words text-base font-extrabold leading-snug text-tinta sm:text-[17px]">{item.titulo}</span>
        {/* Texto + símbolo, junto ao título: o leitor de tela lê "Título, Concluído" (feature 017). */}
        {item.concluido_em && <MarcaConcluido data={dataConclusao ? formatarDataEstudo(item.concluido_em) : undefined} />}
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <SelosEstudo ministerioNome={item.ministerio_nome} novo={item.novo && item.id} />
          {item.publicado_em && (
            <span className="text-[13px] text-tinta-suave">Publicado em {formatarDataEstudo(item.publicado_em)}</span>
          )}
        </span>
        <span className="line-clamp-1 break-words text-[15px] leading-5 text-tinta-suave sm:line-clamp-none">{item.resumo}</span>
      </span>
      {item.capa_id && item.capa_alt && <MiniaturaEstudo estudoId={item.id} imagemId={item.capa_id} alt={item.capa_alt} />}
    </>
  );
  if (visualizacao) {
    return (
      <div className={`${classesCartao("padrao")} ${CONTEUDO} sm:p-5`} data-testid="item-visualizacao">
        {conteudo}
      </div>
    );
  }
  return (
    <Link href={`/estudos/${item.id}`} className={LINHA_OU_CARTAO}>
      {conteudo}
    </Link>
  );
}
