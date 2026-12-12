"use client";
// Marcação "público" (RF-025 a RF-027 da 007; RF-018 a RF-020 da 008): só para administrador e só em informativo
// GERAL (quem usa este componente decide isso). Marcar pede confirmação com o aviso de que o informativo fica
// VISÍVEL NA INTERNET, a qualquer pessoa; o texto muda conforme a situação (já publicado: aparece em poucos
// minutos; senão: assim que for publicado). O campo só vale depois de confirmar. Desmarcar não pede confirmação.
import { useEffect, useRef, useState } from "react";

/** Em que ponto está o informativo que se está marcando (decide o texto do aviso). */
export type SituacaoParaAlerta = "novo" | "rascunho" | "publicado" | "arquivado";

const ALERTA_POR_SITUACAO: Record<SituacaoParaAlerta, string> = {
  novo: "Este informativo ficará visível na internet, a qualquer pessoa, assim que for publicado.",
  rascunho: "Este informativo ficará visível na internet, a qualquer pessoa, assim que for publicado.",
  publicado:
    "Este informativo já está publicado. Ao confirmar, ele passa a aparecer na página pública, visível na internet a qualquer pessoa, em poucos minutos.",
  arquivado: "Este informativo ficará visível na internet, a qualquer pessoa, assim que for publicado de novo.",
};

const BOTAO =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg px-4 text-base font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-marca";

export function ConfirmarPublico({ inicial, situacao }: { inicial: boolean; situacao: SituacaoParaAlerta }) {
  const [marcado, setMarcado] = useState(inicial);
  const [pedindo, setPedindo] = useState(false);
  const cancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (pedindo) cancelar.current?.focus();
  }, [pedindo]);

  return (
    <div className="flex flex-col gap-3">
      {/* O envio vai por um campo escondido: a caixa só reflete o que já foi confirmado. */}
      <input type="hidden" name="publico" value="on" disabled={!marcado} />
      <div className="flex min-h-12 items-center gap-3">
        <input
          id="publico-caixa"
          type="checkbox"
          checked={marcado}
          onChange={(e) => {
            if (e.currentTarget.checked) setPedindo(true);
            else setMarcado(false);
          }}
          className="h-6 w-6"
        />
        <label htmlFor="publico-caixa" className="text-base font-medium text-tinta">
          Público (visível na internet, sem login)
        </label>
      </div>

      {pedindo && (
        <div
          role="alertdialog"
          aria-labelledby="titulo-publico"
          aria-describedby="texto-publico"
          className="flex flex-col gap-3 rounded-lg border border-atencao-texto bg-atencao-fundo p-3"
        >
          <h2 id="titulo-publico" className="text-base font-semibold text-atencao-texto">
            Marcar este informativo como público?
          </h2>
          <p id="texto-publico" className="text-base text-atencao-texto">
            {ALERTA_POR_SITUACAO[situacao]} Não inclua dados pessoais (telefones, endereços, nomes de crianças) no título,
            no texto ou na imagem.
          </p>
          <button
            ref={cancelar}
            type="button"
            onClick={() => setPedindo(false)}
            className={`${BOTAO} border border-borda-controle bg-white text-tinta hover:bg-fundo`}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              setMarcado(true);
              setPedindo(false);
            }}
            className={`${BOTAO} bg-marca text-white hover:bg-marca/90`}
          >
            Marcar como público
          </button>
        </div>
      )}
    </div>
  );
}
