// Resultado da geração: uma escala em rascunho por data (vagas em aberto aparecem como "-" em
// destaque), as limitações por data e quem ficou com zero participações. Componente sem estado: só
// mostra o que a ação devolveu. Datas em formato brasileiro.
import Link from "next/link";
import { Icone } from "@/components/base/Icone";
import { MensagemAtencao, MensagemInfo } from "@/components/MensagemErro";
import { classesCartao } from "@/components/base/Cartao";
import { classesBotao } from "@/components/estilos-botao";
import { SeloVersaoRegras } from "@/components/SeloVersaoRegras";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import type { ResultadoParaTela } from "@/lib/louvor/estado";

const CARTAO = `${classesCartao("padrao")} flex flex-col gap-3`;

export function ResultadoGeracao({ ministerioId, resultado }: { ministerioId: string; resultado: ResultadoParaTela }) {
  const { escalas, limitacoes, datasPuladas, datasComVariosCultos, semParticipacao, flexibilizacoes } = resultado;
  const decisoes = limitacoes.filter((l) => l.gravidade === "decisao_do_lider");
  const porData = new Map<string, typeof limitacoes>();
  for (const l of limitacoes) porData.set(l.data, [...(porData.get(l.data) ?? []), l]);
  const criadas = escalas.length === 0
    ? "Nenhuma escala nova foi criada."
    : escalas.length === 1 ? "1 escala criada em rascunho." : `${escalas.length} escalas criadas em rascunho.`;

  return (
    <section aria-labelledby="titulo-resultado" className="flex flex-col gap-4">
      <h2 id="titulo-resultado" className="text-xl">Escalas geradas</h2>
      <SeloVersaoRegras numero={resultado.versaoRegras.numero} publicadaEm={resultado.versaoRegras.publicadaEm} />
      <MensagemInfo texto={`${criadas} Revise e ajuste como qualquer outra escala; nada foi publicado.`} />
      {datasComVariosCultos.length > 0 && (
        <MensagemAtencao texto={`${datasComVariosCultos.length === 1 ? "Há mais de um culto nesta data" : "Há mais de um culto nestas datas"}: ${datasComVariosCultos.map(formatarDataConsulta).join("; ")}. Abra a escala e escolha o culto em "Dados da escala".`} />
      )}
      {datasPuladas.length > 0 && (
        <MensagemAtencao
          texto={`${datasPuladas.length === 1 ? "Uma data já tem escala publicada e foi pulada" : "Algumas datas já têm escala publicada e foram puladas"}: ${datasPuladas.map(formatarDataConsulta).join("; ")}.`}
        />
      )}

      {decisoes.map((d) => (
        <p key={`${d.data}-${d.vaga}`} role="alert" className="flex items-start gap-2.5 rounded-controle border-2 border-erro bg-erro-fundo p-3 text-base font-medium text-erro-texto">
          <Icone nome="alerta" tamanho={22} className="mt-px" />
          <span><strong>Decisão sua:</strong> ninguém disponível para o Áudio em {formatarDataConsulta(d.data)}.</span>
        </p>
      ))}

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 xl:items-start">
        {escalas.map((e) => (
          <li key={e.data} className={CARTAO}>
            <h3 className="font-titulo text-lg font-extrabold text-tinta">{formatarDataConsulta(e.data)}</h3>
            <ul className="flex flex-col divide-y divide-linha-suave">
              {e.vagas.map((v) => (
                <li key={v.rotulo} className="flex items-center justify-between gap-3 py-2 text-base first:pt-0 last:pb-0">
                  <span className="font-bold text-tinta">{v.rotulo}</span>
                  {v.nome ? (
                    <span className="text-right text-tinta">{v.nome}</span>
                  ) : (
                    <span className="rounded-full bg-atencao-fundo px-3 py-0.5 font-bold text-atencao-texto" aria-label="vaga em aberto">-</span>
                  )}
                </li>
              ))}
            </ul>
            {e.escalaId && (
              <Link href={`/ministerios/${ministerioId}/escalas/${e.escalaId}`} className={classesBotao("secundario")}>
                Revisar e editar esta escala
              </Link>
            )}
          </li>
        ))}
      </ul>

      <nav aria-label="Próximos passos" className="flex flex-col gap-3 sm:flex-row">
        <Link href={`/ministerios/${ministerioId}/resultado?visao=limitacoes${escalas[0] ? `&mes=${escalas[0].data.slice(0, 7)}` : ""}`} className={`${classesBotao("secundario")} sm:w-auto sm:px-6`}>Ver as limitações da geração</Link>
        <Link href={`/ministerios/${ministerioId}/resultado?visao=relatorio${escalas[0] ? `&mes=${escalas[0].data.slice(0, 7)}` : ""}`} className={`${classesBotao("secundario")} sm:w-auto sm:px-6`}>
          Ver o relatório do mês
        </Link>
      </nav>

      <section aria-labelledby="titulo-limitacoes" className={CARTAO}>
        <h3 id="titulo-limitacoes" className="font-titulo text-lg font-extrabold text-tinta">Limitações</h3>
        {limitacoes.length === 0 ? (
          <p className="text-base text-tinta-suave">Todas as vagas principais foram preenchidas.</p>
        ) : (
          [...porData.entries()].map(([data, itens]) => (
            <div key={data} className="flex flex-col gap-1">
              <h4 className="text-base font-bold text-tinta">{formatarDataConsulta(data)}</h4>
              <ul className="list-disc pl-6 text-base text-tinta">
                {itens.map((l, i) => (
                  <li key={i}>
                    <strong>{l.vaga ?? "Regra"}:</strong> {l.motivo}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      {flexibilizacoes.length > 0 && (
        <section aria-labelledby="titulo-flexibilizacoes" className={CARTAO}>
          <h3 id="titulo-flexibilizacoes" className="font-titulo text-lg font-extrabold text-tinta">Preferências flexibilizadas</h3>
          <ul className="list-disc pl-6 text-base text-tinta">
            {flexibilizacoes.map((f, i) => <li key={i}>{f}</li>)}
          </ul>
        </section>
      )}

      {semParticipacao.length > 0 && (
        <section aria-labelledby="titulo-zero" className={CARTAO}>
          <h3 id="titulo-zero" className="font-titulo text-lg font-extrabold text-tinta">Pessoas com zero participações no mês</h3>
          <p className="text-base text-tinta">{semParticipacao.join(", ")}.</p>
        </section>
      )}
    </section>
  );
}
