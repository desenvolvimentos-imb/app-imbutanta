"use client";
// "Vou" e "Não vou" (024, RF-020/RF-021): só aparece em evento que pede confirmação. Todos veem os totais; os nomes só vêm do banco para quem gerencia o evento.
// Mesmo padrão da barra de reações: o resultado só aparece depois de gravado; em erro, o estado anterior fica e há "Tentar de novo".
import { useState, useTransition } from "react";
import { confirmarPresenca } from "@/app/(app)/agenda/acoes";
import { Icone } from "@/components/base/Icone";
import { MensagemErro } from "@/components/MensagemErro";
import type { TotalDePresenca } from "@/lib/agenda/consultas";
import { RESPOSTAS_DE_PRESENCA, ROTULO_DA_PRESENCA, type RespostaPresenca } from "@/lib/agenda/tipos";

export function PresencaDoEvento({ ocorrenciaId, inicial, encerrada }: { ocorrenciaId: string; inicial: TotalDePresenca[]; encerrada: boolean }) {
  const [totais, setTotais] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState<RespostaPresenca | null>(null);
  const [enviando, setEnviando] = useState<RespostaPresenca | null>(null);
  const [pendente, comecar] = useTransition();
  const de = (r: RespostaPresenca) => totais.find((t) => t.resposta === r);
  const comNomes = totais.some((t) => t.nomes.length > 0);

  function tocar(r: RespostaPresenca) {
    const nova = de(r)?.minha ? null : r;
    setErro(null);
    setTentativa(r);
    setEnviando(r);
    comecar(async () => {
      try {
        const res = await confirmarPresenca(ocorrenciaId, nova);
        if (res.ok) {
          setTotais(res.totais);
          setTentativa(null);
        } else setErro(res.erro);
      } catch {
        setErro("Não foi possível concluir agora. Verifique a conexão e tente de novo.");
      }
      setEnviando(null);
    });
  }

  return (
    <section aria-labelledby="titulo-presenca" className="flex flex-col gap-3">
      <h2 id="titulo-presenca" className="font-titulo text-lg font-extrabold text-tinta">
        Você vai?
      </h2>
      <p className="text-[13px] text-tinta-suave">Sua resposta ajuda a organizar o evento. Só quem gerencia vê os nomes; todos veem os totais.</p>
      {encerrada && <p className="text-base text-tinta-suave">Esta data já passou: não dá mais para responder.</p>}
      <ul className="flex flex-wrap gap-2">
        {RESPOSTAS_DE_PRESENCA.map((r) => {
          const t = de(r);
          const minha = t?.minha ?? false;
          return (
            <li key={r}>
              <button
                type="button"
                onClick={() => tocar(r)}
                disabled={pendente || (encerrada && !minha)}
                aria-pressed={minha}
                aria-busy={enviando === r || undefined}
                data-resposta={r}
                className={`flex min-h-12 min-w-28 flex-col items-center justify-center rounded-controle border-2 px-4 py-1 text-base focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-70 ${
                  minha ? "border-marca bg-marca-clara font-extrabold text-marca" : "border-borda-controle bg-superficie font-bold text-tinta hover:bg-marca-clara"
                }`}
              >
                <span>{enviando === r ? "Enviando..." : ROTULO_DA_PRESENCA[r]}</span>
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
      {comNomes && (
        <details className="rounded-controle border border-borda bg-superficie p-3" data-testid="quem-respondeu">
          <summary className="min-h-11 cursor-pointer py-2 font-bold text-tinta">Quem respondeu</summary>
          <ul className="flex flex-col gap-1">
            {RESPOSTAS_DE_PRESENCA.filter((r) => (de(r)?.nomes.length ?? 0) > 0).map((r) => (
              <li key={r}>
                <strong>{ROTULO_DA_PRESENCA[r]}:</strong> {de(r)!.nomes.join(", ")}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
