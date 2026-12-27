"use client";
// As cinco reações de um evento (024, RF-016 a RF-019). Uma por pessoa e data: tocar de novo retira, tocar em outra troca. O resultado SÓ aparece depois de
// gravado: enquanto isso o botão tocado mostra "Enviando..." e, se falhar, o estado anterior fica e aparece "Tentar de novo". O emoji é só desenho
// (`aria-hidden`): o nome em texto está sempre visível. Não há comentários nem texto livre.
import { useState, useTransition } from "react";
import { reagir } from "@/app/(app)/agenda/acoes";
import { Icone } from "@/components/base/Icone";
import { MensagemErro } from "@/components/MensagemErro";
import type { TotalDeReacao } from "@/lib/agenda/consultas";
import { EMOJIS, REACOES, type EmojiReacao } from "@/lib/agenda/tipos";

export function BarraDeReacoes({ ocorrenciaId, inicial }: { ocorrenciaId: string; inicial: TotalDeReacao[] }) {
  const [totais, setTotais] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState<EmojiReacao | null>(null);
  const [pendente, comecar] = useTransition();
  const [enviando, setEnviando] = useState<EmojiReacao | null>(null);
  const de = (e: EmojiReacao) => totais.find((t) => t.emoji === e);

  function tocar(e: EmojiReacao) {
    const nova = de(e)?.minha ? null : e;
    setErro(null);
    setTentativa(e);
    setEnviando(e);
    comecar(async () => {
      try {
        const r = await reagir(ocorrenciaId, nova);
        if (r.ok) {
          setTotais(r.totais);
          setTentativa(null);
        } else setErro(r.erro);
      } catch {
        setErro("Não foi possível concluir agora. Verifique a conexão e tente de novo.");
      }
      setEnviando(null);
    });
  }

  return (
    <section aria-labelledby="titulo-reacoes" className="flex flex-col gap-3">
      <h2 id="titulo-reacoes" className="font-titulo text-lg font-extrabold text-tinta">
        Reações
      </h2>
      <p className="text-[13px] leading-snug text-tinta-suave">Uma reação por pessoa. Todos que veem o evento veem quem reagiu.</p>
      <ul className="grid grid-cols-3 gap-1.5 min-[360px]:grid-cols-5 sm:flex sm:flex-wrap sm:gap-2" aria-label="Reagir ao evento">
        {EMOJIS.map((e) => {
          const t = de(e);
          const minha = t?.minha ?? false;
          return (
            <li key={e}>
              <button
                type="button"
                onClick={() => tocar(e)}
                disabled={pendente}
                aria-pressed={minha}
                aria-busy={enviando === e || undefined}
                data-emoji={e}
                className={`flex size-full min-h-12 flex-col items-center justify-center rounded-controle border-2 py-1.5 text-[13px] leading-snug sm:min-w-20 sm:px-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-70 ${
                  minha ? "border-marca bg-marca-clara font-extrabold text-marca" : "border-borda-controle bg-superficie font-bold text-tinta hover:bg-marca-clara"
                }`}
              >
                <span aria-hidden="true" className="text-xl leading-none">
                  {REACOES[e].emoji}
                </span>
                <span>{enviando === e ? "Enviando..." : REACOES[e].nome}</span>
                <span className="text-xs font-normal text-tinta-suave">
                  {minha && <Icone nome="confirmar" tamanho={20} className="mr-0.5 inline size-3.5 align-text-bottom" />}
                  {t?.total ?? 0}
                  <span className="sr-only"> {(t?.total ?? 0) === 1 ? "pessoa" : "pessoas"}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {erro && (
        <div className="flex flex-col gap-2">
          <MensagemErro texto={erro} />
          {tentativa && (
            <button type="button" onClick={() => tocar(tentativa)} className="min-h-11 self-start rounded-controle border-2 border-borda-controle px-4 font-bold text-tinta">
              Tentar de novo
            </button>
          )}
        </div>
      )}
      <details className="rounded-controle border border-borda bg-superficie p-3">
        <summary className="min-h-11 cursor-pointer py-2 font-bold text-tinta">Quem reagiu</summary>
        {totais.length === 0 ? (
          <p className="text-base text-tinta-suave">Ninguém reagiu ainda.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {EMOJIS.filter((e) => de(e)).map((e) => (
              <li key={e}>
                <span aria-hidden="true">{REACOES[e].emoji} </span>
                <strong>{REACOES[e].nome}:</strong> {de(e)!.nomes.join(", ")}
              </li>
            ))}
          </ul>
        )}
      </details>
    </section>
  );
}
