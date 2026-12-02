// Resultado da geração: uma escala em rascunho por data (vagas em aberto aparecem como "-" em
// destaque), as limitações por data e quem ficou com zero participações. Componente sem estado: só
// mostra o que a ação devolveu. Datas em formato brasileiro.
import Link from "next/link";
import { classesBotao } from "@/components/estilos-botao";
import { SeloVersaoRegras } from "@/components/SeloVersaoRegras";
import { formatarDataConsulta } from "@/lib/disponibilidade/datas";
import type { ResultadoParaTela } from "@/lib/louvor/estado";

export function ResultadoGeracao({ ministerioId, resultado }: { ministerioId: string; resultado: ResultadoParaTela }) {
  const { escalas, limitacoes, datasPuladas, semParticipacao, flexibilizacoes } = resultado;
  const decisoes = limitacoes.filter((l) => l.gravidade === "decisao_do_lider");
  const porData = new Map<string, typeof limitacoes>();
  for (const l of limitacoes) porData.set(l.data, [...(porData.get(l.data) ?? []), l]);

  return (
    <section aria-labelledby="titulo-resultado" className="flex flex-col gap-4">
      <h2 id="titulo-resultado" className="text-xl font-semibold">Escalas geradas</h2>
      <SeloVersaoRegras numero={resultado.versaoRegras.numero} publicadaEm={resultado.versaoRegras.publicadaEm} />
      <p role="status" className="rounded-lg border border-blue-900 bg-blue-50 p-3 text-base text-blue-950">
        {escalas.length === 0
          ? "Nenhuma escala nova foi criada."
          : escalas.length === 1 ? "1 escala criada em rascunho." : `${escalas.length} escalas criadas em rascunho.`}{" "}
        Revise e ajuste como qualquer outra escala; nada foi publicado.
      </p>
      {datasPuladas.length > 0 && (
        <p role="status" className="rounded-lg border border-orange-800 bg-orange-50 p-3 text-base text-orange-950">
          {datasPuladas.length === 1 ? "Uma data já tem escala publicada e foi pulada" : "Algumas datas já têm escala publicada e foram puladas"}:{" "}
          {datasPuladas.map(formatarDataConsulta).join("; ")}.
        </p>
      )}

      {decisoes.map((d) => (
        <p key={`${d.data}-${d.vaga}`} role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-950">
          <strong>Decisão sua:</strong> ninguém disponível para o Áudio em {formatarDataConsulta(d.data)}.
        </p>
      ))}

      <ul className="flex flex-col gap-3">
        {escalas.map((e) => (
          <li key={e.data} className="flex flex-col gap-3 rounded-lg border border-slate-400 p-4">
            <h3 className="text-lg font-semibold">{formatarDataConsulta(e.data)}</h3>
            <ul className="flex flex-col gap-1">
              {e.vagas.map((v) => (
                <li key={v.rotulo} className="flex justify-between gap-3 text-base">
                  <span className="font-medium">{v.rotulo}</span>
                  {v.nome ? (
                    <span>{v.nome}</span>
                  ) : (
                    <span className="rounded border border-orange-800 bg-orange-50 px-2 font-semibold text-orange-950" aria-label="vaga em aberto">-</span>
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

      <nav aria-label="Próximos passos" className="flex flex-col gap-3">
        <Link href={`/ministerios/${ministerioId}/louvor/limitacoes`} className={classesBotao("secundario")}>Ver as limitações da geração</Link>
        <Link href={`/ministerios/${ministerioId}/louvor/relatorio${escalas[0] ? `?mes=${escalas[0].data.slice(0, 7)}` : ""}`} className={classesBotao("secundario")}>
          Ver o relatório do mês
        </Link>
      </nav>

      <section aria-labelledby="titulo-limitacoes" className="flex flex-col gap-2">
        <h3 id="titulo-limitacoes" className="text-lg font-semibold">Limitações</h3>
        {limitacoes.length === 0 ? (
          <p className="rounded-lg bg-slate-100 p-3 text-base">Todas as vagas principais foram preenchidas.</p>
        ) : (
          [...porData.entries()].map(([data, itens]) => (
            <div key={data} className="flex flex-col gap-1">
              <h4 className="text-base font-semibold">{formatarDataConsulta(data)}</h4>
              <ul className="list-disc pl-6 text-base">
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
        <section aria-labelledby="titulo-flexibilizacoes" className="flex flex-col gap-2">
          <h3 id="titulo-flexibilizacoes" className="text-lg font-semibold">Preferências flexibilizadas</h3>
          <ul className="list-disc pl-6 text-base">
            {flexibilizacoes.map((f, i) => <li key={i}>{f}</li>)}
          </ul>
        </section>
      )}

      {semParticipacao.length > 0 && (
        <section aria-labelledby="titulo-zero" className="flex flex-col gap-2">
          <h3 id="titulo-zero" className="text-lg font-semibold">Pessoas com zero participações no mês</h3>
          <p className="text-base">{semParticipacao.join(", ")}.</p>
        </section>
      )}
    </section>
  );
}
