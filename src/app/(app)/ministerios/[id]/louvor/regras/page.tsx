import type { Metadata } from "next";
import Link from "next/link";
import { Etiqueta } from "@/components/base/Etiqueta";
import { MensagemInfo } from "@/components/MensagemErro";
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

  const CARTAO = "flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4 lg:p-5";
  const secaoVigente = (
      <section aria-labelledby="titulo-vigente" className={CARTAO}>
        <h2 id="titulo-vigente" className="text-lg">Versão vigente</h2>
        <SeloVersaoRegras numero={vigente.numero} publicadaEm={vigente.publicadaEm} />
        <p className="text-base text-tinta">
          {vigente.publicadaPorNome ? `Publicada por ${vigente.publicadaPorNome}. ` : ""}
          {vigente.nota ? `Nota: ${vigente.nota}` : ""}
        </p>
        <p className="text-sm text-tinta-suave">A geração, o relatório e a conferência usam esta versão.</p>
        <div className="flex flex-col items-start">
          <Link href={`${base}/historico`} className={classesBotao("link")}>Ver o histórico das versões</Link>
          {!edicao && <Link href={`${base}/exportar`} className={classesBotao("link")}>Exportar as regras para uma IA</Link>}
          {!edicao && ministerio.ativo && <Link href={`${base}/importar`} className={classesBotao("link")}>Importar regras de uma IA</Link>}
        </div>
      </section>
  );

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-tight">Regras do Louvor</h1>
        <p className="text-base text-tinta-suave">
          São as regras que o gerador segue. As <strong>obrigatórias</strong> nunca são descumpridas pela geração; as{" "}
          <strong>preferências</strong> são buscadas, mas podem ceder, e toda flexibilização é justificada no relatório.
        </p>
      </div>

      {importada === "1" && (
        <MensagemInfo texto="Importado para a versão em edição. A versão vigente não mudou. Teste e publique quando estiver pronto." />
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        {!edicao && secaoVigente}

        {edicao && resumo ? (
          <section aria-labelledby="titulo-edicao" className="flex flex-col gap-3 rounded-cartao border-2 border-marca bg-superficie p-4 lg:p-5">
            <h2 id="titulo-edicao" className="text-lg">Versão em edição</h2>
            <p className="text-base text-tinta">
              Começada em {dataHoraBrasileira(edicao.criadaEm)}{edicao.criadaPorNome ? ` por ${edicao.criadaPorNome}` : ""}, a partir da versão{" "}
              {edicao.baseNumero ?? vigente.numero}. Só vale quando for publicada.
            </p>
            <p className="flex flex-wrap gap-2">
              <Etiqueta tom="neutra">
                {resumo.alteradas === 0 ? "Nenhuma regra alterada" : `${resumo.alteradas} ${resumo.alteradas === 1 ? "regra alterada" : "regras alteradas"}`}
              </Etiqueta>
              <Etiqueta tom={resumo.erros > 0 ? "erro" : "sucesso"} icone={resumo.erros > 0 ? "alerta" : "confirmar"}>
                {resumo.erros > 0 ? `Com erros (${resumo.erros})` : "Sem erros"}
              </Etiqueta>
            </p>
            <a href="#regras-da-edicao" className={`${classesBotao("primario")} sm:w-fit sm:self-start sm:px-8`}>Continuar editando</a>
            {resumo.mudadas.length > 0 && (
              <div className="flex flex-col gap-1">
                <h3 className="font-titulo text-base font-extrabold text-tinta">O que já mudou nesta edição</h3>
                <ul className="flex flex-col divide-y divide-linha-suave">
                  {resumo.mudadas.map((m) => (
                    <li key={m.codigo} className="flex flex-wrap items-center justify-between gap-2 py-1 text-base text-tinta">
                      <span>{m.titulo}</span>
                      <Link href={`${base}/editar/${m.codigo}`} className={classesBotao("link")}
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
          <section aria-labelledby="titulo-sem-edicao" className={CARTAO}>
            <h2 id="titulo-sem-edicao" className="text-lg">Nada em edição</h2>
            <p className="text-base text-tinta">
              Para mudar uma regra, comece uma edição: ela nasce como uma cópia da versão vigente e só vale quando você publicar.
            </p>
            {ministerio.ativo ? <ComecarEdicao ministerioId={ministerio.id} /> : (
              <MensagemInfo texto="Ministério desativado: não é possível editar as regras." />
            )}
          </section>
        )}

        {edicao && secaoVigente}
      </div>

      <p id="regras-da-edicao" className="scroll-mt-4 px-1 text-xs font-extrabold uppercase tracking-[0.08em] text-tinta-suave">{edicao ? "Regras da versão em edição" : "Regras da versão vigente"}</p>
      <ConjuntoDeRegras regras={regras} hrefEditar={edicao ? (codigo) => `${base}/editar/${codigo}` : undefined} />

      <section aria-labelledby="titulo-por-geracao" className={CARTAO}>
        <h2 id="titulo-por-geracao" className="text-lg">Definidas a cada geração</h2>
        <p className="text-base text-tinta">
          Os <strong>ministros do mês</strong> informados pelo líder e as <strong>restrições do mês</strong> (pessoa que não pode
          uma função, que só pode em certas datas ou com limite de participações diferente) também são obrigatórios, mas
          valem só para a geração e para o mês informado; nunca são reaproveitados em outros meses.
        </p>
      </section>
    </>
  );
}
