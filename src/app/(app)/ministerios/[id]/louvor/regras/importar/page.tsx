import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ImportarRegras } from "@/components/ImportarRegras";
import { arquivoEmTexto, exportarConjunto } from "@/lib/louvor/arquivo-regras";
import { carregarRegras } from "../acesso";

export const metadata: Metadata = { title: "Importar regras do Louvor" };

// Importar (006): o líder cola ou escolhe o arquivo devolvido pela IA; o app valida, mostra as diferenças e, só depois
// da confirmação, coloca o conteúdo na versão em edição. A versão vigente nunca muda por aqui.
export default async function PaginaImportarRegras({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ministerio, conjunto } = await carregarRegras(id, `/ministerios/${id}/louvor/regras/importar`);
  if (!ministerio.ativo) notFound();
  return (
    <>
      <Link href={`/ministerios/${ministerio.id}/louvor/regras`} className="text-base font-medium text-blue-900 underline">← Regras do Louvor</Link>
      <h1 className="text-2xl font-bold">Importar regras</h1>
      <p className="text-base text-slate-800">
        Traga o arquivo de regras que a IA devolveu. O aplicativo confere cada regra e mostra o que muda, em palavras, antes de qualquer coisa
        ser importada. Com uma versão em edição aberta, a caixa já vem com as regras dela em JSON, para você continuar ajustando o texto. Se você ainda não exportou, comece em <Link href={`/ministerios/${ministerio.id}/louvor/regras/exportar`} className="font-medium text-blue-900 underline">Exportar</Link>.
      </p>
      <ImportarRegras ministerioId={ministerio.id} textoInicial={conjunto.edicao ? arquivoEmTexto(exportarConjunto(conjunto.edicao.regras)) : ""} />
    </>
  );
}
