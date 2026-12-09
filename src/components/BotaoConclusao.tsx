"use client";
// O botão de concluir o estudo (feature 017, RF-001 a RF-007, RF-027). Fica no fim do conteúdo, antes do quiz.
// NUNCA mostra "Concluído" antes de o banco guardar (RF-006): ao tocar, o botão fica em "Salvando…" e só depois da resposta troca de estado;
// se falhar, mostra o erro e mantém o estado anterior. Toque duplo não duplica: enquanto salva, novos toques são ignorados (e o banco, de
// qualquer modo, aceita no máximo uma conclusão por pessoa e estudo).
import { useState, useTransition } from "react";
import { alternarConclusao } from "@/app/(app)/estudos/acoes";
import { MarcaConcluido } from "@/components/MarcaConcluido";
import { formatarDataEstudo } from "@/lib/estudos/datas";

const BASE =
  "inline-flex min-h-14 w-full items-center justify-center rounded-lg px-5 text-lg font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 sm:w-auto sm:min-w-64";

export function BotaoConclusao({
  estudoId,
  concluidoEm: inicial,
  editadoEm,
}: {
  estudoId: string;
  /** Data da conclusão da pessoa neste estudo, ou nulo. */
  concluidoEm: string | null;
  /** Última edição do conteúdo do estudo, para o aviso "Editado depois de concluir". */
  editadoEm: string | null;
}) {
  const [concluidoEm, setConcluidoEm] = useState<string | null>(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [anuncio, setAnuncio] = useState("");
  const [pendente, iniciar] = useTransition();

  const concluido = concluidoEm !== null;
  const editadoDepois = concluido && editadoEm !== null && new Date(editadoEm).getTime() > new Date(concluidoEm).getTime();

  function tocar() {
    if (pendente) return;
    setErro(null);
    const acao = concluido ? "desmarcar" : "marcar";
    iniciar(async () => {
      let r: Awaited<ReturnType<typeof alternarConclusao>>;
      try {
        r = await alternarConclusao(estudoId, acao);
      } catch {
        // Sem internet a chamada nem chega ao servidor: mesmo erro, mesmo estado anterior.
        r = { ok: false, erro: "Não foi possível guardar agora. Verifique sua internet." };
      }
      if (!r.ok) {
        // Estado anterior mantido: nada de "concluído" sem estar guardado.
        setErro(r.erro);
        setAnuncio(r.erro);
        return;
      }
      setConcluidoEm(r.concluidoEm);
      setAnuncio(r.concluidoEm ? "Estudo marcado como concluído." : "Conclusão desmarcada.");
    });
  }

  return (
    <section aria-labelledby="titulo-conclusao" className="flex flex-col gap-3 rounded-lg border-2 border-slate-300 p-4" data-testid="conclusao-estudo">
      <h2 id="titulo-conclusao" className="text-xl font-semibold text-slate-900">
        Terminou de ler?
      </h2>
      {concluido && (
        <p className="flex flex-wrap items-center gap-2 text-base text-slate-900" data-testid="estado-conclusao">
          <MarcaConcluido data={formatarDataEstudo(concluidoEm)} />
        </p>
      )}
      {editadoDepois && editadoEm && (
        <p className="rounded-lg border border-amber-800 bg-amber-50 p-3 text-base text-amber-950" data-testid="aviso-editado-depois">
          <strong>Editado depois de concluir</strong> em {formatarDataEstudo(editadoEm)}. Você pode reler.
        </p>
      )}
      <button
        type="button"
        onClick={tocar}
        aria-disabled={pendente}
        aria-busy={pendente}
        data-testid="botao-conclusao"
        className={`${BASE} ${concluido ? "border-2 border-blue-900 bg-white text-blue-900 hover:bg-blue-50" : "bg-blue-900 text-white hover:bg-blue-950"} ${pendente ? "opacity-70" : ""}`}
      >
        {pendente ? "Salvando…" : concluido ? "Desmarcar conclusão" : "Marcar como concluído"}
      </button>
      {erro && (
        <p role="alert" className="rounded-lg border border-red-800 bg-red-50 p-3 text-base text-red-900" data-testid="erro-conclusao">
          {erro} Toque no botão para tentar de novo.
        </p>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {anuncio}
      </p>
    </section>
  );
}
