// Um item da lista de estudos: UM ÚNICO LINK (alvo grande) para o estudo completo, com capa, selos, título, resumo e
// data de publicação (RF-015, RF-016).
import Link from "next/link";
import { MarcaConcluido } from "@/components/MarcaConcluido";
import { MiniaturaEstudo } from "@/components/MiniaturaEstudo";
import { SelosEstudo } from "@/components/SelosEstudo";
import type { EstudoLeitura } from "@/lib/estudos/consultas";
import { formatarDataEstudo } from "@/lib/estudos/datas";

const CLASSES = "flex min-h-14 gap-3 rounded-lg border border-slate-400 p-4";

/** `visualizacao`: o mesmo item, sem link, para a gestão conferir como os leitores o verão (antes de publicar). */
export function ItemEstudo({ item, visualizacao = false, dataConclusao = false }: { item: EstudoLeitura; visualizacao?: boolean; /** Mostra "Concluído em {data}" (a tela Meu progresso). */ dataConclusao?: boolean }) {
  const conteudo = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <SelosEstudo ministerioNome={item.ministerio_nome} novo={item.novo} />
        <span className="break-words text-lg font-semibold text-blue-950">{item.titulo}</span>
        {/* Texto + símbolo, junto ao título: o leitor de tela lê "Título, Concluído" (feature 017). */}
        {item.concluido_em && <MarcaConcluido data={dataConclusao ? formatarDataEstudo(item.concluido_em) : undefined} />}
        <span className="break-words text-base text-slate-800">{item.resumo}</span>
        {item.publicado_em && (
          <span className="text-sm text-slate-700">Publicado em {formatarDataEstudo(item.publicado_em)}</span>
        )}
      </span>
      {item.capa_id && item.capa_alt && <MiniaturaEstudo estudoId={item.id} imagemId={item.capa_id} alt={item.capa_alt} />}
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
    <Link href={`/estudos/${item.id}`} className={`${CLASSES} hover:bg-slate-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700`}>
      {conteudo}
    </Link>
  );
}
