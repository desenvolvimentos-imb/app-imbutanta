import type { Metadata } from "next";
import Link from "next/link";
import { AcoesDaEdicaoLinks } from "@/components/AcoesDaEdicaoLinks";
import { ComecarEdicao, DescartarEdicao } from "@/components/AcoesDaEdicao";
import { ConjuntoDeRegras } from "@/components/ConjuntoDeRegras";
import { classesBotao } from "@/components/estilos-botao";
import { SeloVersaoRegras } from "@/components/SeloVersaoRegras";
import { contextoDeValidacao } from "@/lib/louvor/dados";
import { compararConjuntos, contarDiferencas } from "@/lib/louvor/diferencas";
import { validarConjunto } from "@/lib/louvor/conjunto-regras";
import { dataHoraBrasileira } from "@/lib/louvor/formato";
import { carregarRegras } from "./acesso";

export const metadata: Metadata = { title: "Regras do Louvor" };

// Regras do Louvor (006): mostra a versão VIGENTE e a versão EM EDIÇÃO, se houver. A geração, o relatório e a
// conferência usam só a vigente; a edição é uma cópia de trabalho que só vale quando for publicada. Só gestor
// de ministério com regras; os demais recebem "não encontrado".
export default async function PaginaRegras({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ importada?: string }> }) {
  const { id } = await params;
  const { importada } = await searchParams;
  const { ministerio, conjunto } = await carregarRegras(id, `/ministerios/${id}/louvor/regras`);
  const { vigente, edicao } = conjunto;
  const base = `/ministerios/${ministerio.id}/louvor/regras`;

  // Resumo da edição: quantas regras mudaram e se há erros (calculado pelo catálogo, no servidor).
  let resumo: { alteradas: number; erros: number; mudadas: { codigo: string; titulo: string; situacao: string }[] } | null = null;
  if (edicao) {
    const contexto = await contextoDeValidacao(ministerio.id);
    const diferencas = compararConjuntos(vigente.regras, edicao.regras);
    const mudancas = contarDiferencas(diferencas);
    resumo = {
      mudadas: diferencas.filter((d) => d.situacao !== "inalterada"),
      alteradas: mudancas.criada + mudancas.alterada + mudancas.ativada + mudancas.desativada,
      erros: contexto ? validarConjunto(edicao.regras, contexto).length : 0,
    };
  }
  const regras = edicao?.regras ?? vigente.regras;

  const secaoVigente = (
      <section aria-labelledby="titulo-vigente" className="flex flex-col gap-2 rounded-lg border border-slate-500 p-4">
        <h2 id="titulo-vigente" className="text-lg font-semibold">Versão vigente</h2>
        <SeloVersaoRegras numero={vigente.numero} publicadaEm={vigente.publicadaEm} />
        <p className="text-base">
          {vigente.publicadaPorNome ? `Publicada por ${vigente.publicadaPorNome}. ` : ""}
          {vigente.nota ? `Nota: ${vigente.nota}` : ""}
        </p>
        <p className="text-sm text-slate-700">A geração, o relatório e a conferência usam esta versão.</p>
        <Link href={`${base}/historico`} className="inline-flex min-h-11 w-fit items-center text-base font-medium text-blue-900 underline">Ver o histórico das versões</Link>
        {!edicao && <Link href={`${base}/exportar`} className="inline-flex min-h-11 w-fit items-center text-base font-medium text-blue-900 underline">Exportar as regras para uma IA</Link>}
        {!edicao && ministerio.ativo && <Link href={`${base}/importar`} className="inline-flex min-h-11 w-fit items-center text-base font-medium text-blue-900 underline">Importar regras de uma IA</Link>}
      </section>
  );

  return (
    <>
      <Link href={`/ministerios/${ministerio.id}/louvor`} className="text-base font-medium text-blue-900 underline">
        ← Escalas automáticas
      </Link>
      <h1 className="text-2xl font-bold">Regras do Louvor</h1>
      <p className="text-base text-slate-800">
        São as regras que o gerador segue. As <strong>obrigatórias</strong> nunca são descumpridas pela geração; as{" "}
        <strong>preferências</strong> são buscadas, mas podem ceder, e toda flexibilização é justificada no relatório.
      </p>

      {importada === "1" && (
        <p role="status" className="rounded-lg border border-green-900 bg-green-50 p-3 text-base text-green-950">
          <span aria-hidden="true">✓ </span>Importado para a versão em edição. A versão vigente não mudou. Teste e publique quando estiver pronto.
        </p>
      )}

      {!edicao && secaoVigente}

      {edicao && resumo ? (
        <section aria-labelledby="titulo-edicao" className="flex flex-col gap-3 rounded-lg border border-blue-900 bg-blue-50 p-4">
          <h2 id="titulo-edicao" className="text-lg font-semibold">Versão em edição</h2>
          <p className="text-base">
            Começada em {dataHoraBrasileira(edicao.criadaEm)}{edicao.criadaPorNome ? ` por ${edicao.criadaPorNome}` : ""}, a partir da versão{" "}
            {edicao.baseNumero ?? vigente.numero}. Só vale quando for publicada.
          </p>
          <p className="flex flex-wrap gap-2 text-sm font-semibold">
            <span className="rounded border border-slate-700 bg-white px-2 py-0.5">
              {resumo.alteradas === 0 ? "Nenhuma regra alterada" : `${resumo.alteradas} ${resumo.alteradas === 1 ? "regra alterada" : "regras alteradas"}`}
            </span>
            <span className={`rounded border px-2 py-0.5 ${resumo.erros > 0 ? "border-red-800 bg-red-50 text-red-950" : "border-green-900 bg-green-50 text-green-950"}`}>
              <span aria-hidden="true">{resumo.erros > 0 ? "⚠ " : "✓ "}</span>
              {resumo.erros > 0 ? `Com erros (${resumo.erros})` : "Sem erros"}
            </span>
          </p>
          <a href="#regras-da-edicao" className={classesBotao("primario")}>Continuar editando</a>
          {resumo.mudadas.length > 0 && (
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-semibold">O que já mudou nesta edição</h3>
              <ul className="flex flex-col">
                {resumo.mudadas.map((m) => (
                  <li key={m.codigo} className="flex flex-wrap items-center justify-between gap-2 text-base">
                    <span>{m.titulo}</span>
                    <Link href={`${base}/editar/${m.codigo}`} className="inline-flex min-h-11 items-center font-medium text-blue-900 underline"
                          aria-label={`Editar regra: ${m.titulo}`}>Editar</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <AcoesDaEdicaoLinks base={base} />
          <DescartarEdicao ministerioId={ministerio.id} />
        </section>
      ) : (
        <section aria-labelledby="titulo-sem-edicao" className="flex flex-col gap-3 rounded-lg border border-slate-500 p-4">
          <h2 id="titulo-sem-edicao" className="text-lg font-semibold">Nada em edição</h2>
          <p className="text-base">
            Para mudar uma regra, comece uma edição: ela nasce como uma cópia da versão vigente e só vale quando você publicar.
          </p>
          {ministerio.ativo ? <ComecarEdicao ministerioId={ministerio.id} /> : (
            <p role="status" className="rounded-lg border border-slate-500 bg-slate-100 p-3 text-base">Ministério desativado: não é possível editar as regras.</p>
          )}
        </section>
      )}

      {edicao && secaoVigente}

      <p id="regras-da-edicao" className="scroll-mt-4 text-base font-medium">{edicao ? "Regras da versão em edição" : "Regras da versão vigente"}</p>
      <ConjuntoDeRegras regras={regras} hrefEditar={edicao ? (codigo) => `${base}/editar/${codigo}` : undefined} />

      <section aria-labelledby="titulo-por-geracao" className="flex flex-col gap-2">
        <h2 id="titulo-por-geracao" className="text-xl font-semibold">Definidas a cada geração</h2>
        <p className="text-base">
          Os <strong>ministros do mês</strong> informados pelo líder e as <strong>restrições do mês</strong> (pessoa que não pode
          uma função, que só pode em certas datas ou com limite de participações diferente) também são obrigatórios, mas
          valem só para a geração e para o mês informado; nunca são reaproveitados em outros meses.
        </p>
      </section>
    </>
  );
}
