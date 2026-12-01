import type { Metadata } from "next";
import Link from "next/link";
import { ExportarRegras } from "@/components/ExportarRegras";
import { arquivoEmTexto, exportarConjunto } from "@/lib/louvor/arquivo-regras";
import { contextoDeValidacao } from "@/lib/louvor/dados";
import { montarPrompt } from "@/lib/louvor/prompt-ia";
import { carregarRegras } from "../acesso";

export const metadata: Metadata = { title: "Exportar as regras do Louvor" };

// Exportar (006): o arquivo de regras e o prompt para uma IA externa, da versão em edição ou, sem edição, da
// vigente. O conteúdo é montado aqui, sem dados de pessoas; o aviso de IA externa aparece antes dos botões.
export default async function PaginaExportarRegras({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ministerio, conjunto } = await carregarRegras(id, `/ministerios/${id}/louvor/regras/exportar`);
  const contexto = await contextoDeValidacao(ministerio.id);
  const edicao = conjunto.edicao;
  const regras = edicao ? edicao.regras : conjunto.vigente.regras;
  const arquivo = exportarConjunto(regras);
  const origem = edicao ? "versão em edição" : `versão vigente (versão ${conjunto.vigente.numero})`;

  return (
    <>
      <Link href={`/ministerios/${ministerio.id}/louvor/regras`} className="text-base font-medium text-blue-900 underline">← Regras do Louvor</Link>
      <h1 className="text-2xl font-bold">Exportar as regras</h1>
      <p className="text-base text-slate-800">
        Leve as regras a uma inteligência artificial para pedir alterações e traga o resultado de volta em <strong>Importar</strong>.
        O aplicativo não conversa com nenhuma IA: você faz essa ponte.
      </p>
      <ExportarRegras
        nomeDoArquivo={edicao ? "regras-louvor.json" : `regras-louvor-v${conjunto.vigente.numero}.json`}
        texto={arquivoEmTexto(arquivo)}
        prompt={montarPrompt(arquivo, contexto?.funcoes.map((f) => f.nome) ?? [])}
        origem={origem}
      />
    </>
  );
}
