"use client";
// Repetição do evento (024, RF-032): "Não repete", "Toda semana", "A cada 2 semanas" ou "Todo mês no mesmo dia", com data final OBRIGATÓRIA (no máximo
// um ano) e o total de datas mostrado na tela, com o limite. Em "Todas" na edição, a frequência e o dia aparecem só para leitura.
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ERRO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MAX_OCORRENCIAS } from "@/lib/agenda/limites";
import { ateMaximo, contarOcorrencias, dataValida, temDiaAjustado, textoDaRegra } from "@/lib/agenda/repeticao";
import { REPETICOES, ROTULO_DA_REPETICAO, type Repeticao } from "@/lib/agenda/tipos";

export function CampoRepeticao({
  data,
  repeticao,
  repeteAte,
  aoMudar,
  somenteLeitura = false,
  erroRepeteAte,
}: {
  data: string;
  repeticao: Repeticao;
  repeteAte: string;
  aoMudar: (campo: "repeticao" | "repete_ate", valor: string) => void;
  /** Edição com "Todas": a frequência não muda (só a data final). */
  somenteLeitura?: boolean;
  erroRepeteAte?: string;
}) {
  const repete = repeticao !== "nao_repete";
  const total = repete && dataValida(data) && dataValida(repeteAte) && repeteAte >= data ? contarOcorrencias(data, repeticao, repeteAte) : null;
  return (
    <fieldset className="flex flex-col gap-3 rounded-cartao border border-borda bg-superficie p-4">
      <legend className="px-1 font-titulo text-lg font-extrabold text-tinta">Repetição</legend>
      {somenteLeitura ? (
        <>
          <p className="text-base text-tinta">{textoDaRegra(repeticao)}</p>
          <p className={CLASSES_DICA}>A frequência e o dia não mudam em &quot;Todas as ocorrências&quot;. Só a data final pode mudar.</p>
          <input type="hidden" name="repeticao" value={repeticao} />
        </>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="repeticao" className={CLASSES_ROTULO}>
            Repete
          </label>
          <select id="repeticao" name="repeticao" value={repeticao} onChange={(e) => aoMudar("repeticao", e.currentTarget.value)} className={CLASSES_CAMPO}>
            {REPETICOES.map((r) => (
              <option key={r} value={r}>
                {ROTULO_DA_REPETICAO[r]}
              </option>
            ))}
          </select>
        </div>
      )}
      {repete && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="repete_ate" className={CLASSES_ROTULO}>
            Repete até
          </label>
          <input
            id="repete_ate"
            name="repete_ate"
            type="date"
            value={repeteAte}
            min={dataValida(data) ? data : undefined}
            max={dataValida(data) ? ateMaximo(data) : undefined}
            onChange={(e) => aoMudar("repete_ate", e.currentTarget.value)}
            aria-invalid={erroRepeteAte ? true : undefined}
            aria-describedby={erroRepeteAte ? "repete_ate-erro" : "repete_ate-ajuda"}
            className={CLASSES_CAMPO}
          />
          <p id="repete_ate-ajuda" className={CLASSES_DICA} aria-live="polite">
            {total === null
              ? `Obrigatória, no máximo um ano depois da primeira data. Um evento pode ter até ${MAX_OCORRENCIAS} datas.`
              : `Serão ${total} ${total === 1 ? "data" : "datas"} (máximo ${MAX_OCORRENCIAS}).`}
          </p>
          {temDiaAjustado(data, repeticao) && (
            <p className={CLASSES_DICA}>Nos meses em que o dia {data.slice(8)} não existe, o evento cai no último dia do mês.</p>
          )}
          {erroRepeteAte && (
            <p id="repete_ate-erro" className={CLASSES_ERRO}>
              {erroRepeteAte}
            </p>
          )}
        </div>
      )}
    </fieldset>
  );
}
