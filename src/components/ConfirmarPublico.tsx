"use client";
// Marcação "público" (RF-025 a RF-027): só para administrador e só em informativo GERAL (quem usa este
// componente decide isso). Marcar pede confirmação com o aviso de visibilidade; o campo só vale depois de
// confirmar. Desmarcar não pede confirmação.
import { useEffect, useRef, useState } from "react";

const BOTAO =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg px-4 text-base font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";

export function ConfirmarPublico({ inicial }: { inicial: boolean }) {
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
        <label htmlFor="publico-caixa" className="text-base font-medium text-slate-900">
          Público (poderá ser visto sem login no futuro)
        </label>
      </div>

      {pedindo && (
        <div
          role="alertdialog"
          aria-labelledby="titulo-publico"
          aria-describedby="texto-publico"
          className="flex flex-col gap-3 rounded-lg border border-amber-800 bg-amber-50 p-3"
        >
          <h2 id="titulo-publico" className="text-base font-semibold text-amber-950">
            Marcar este informativo como público?
          </h2>
          <p id="texto-publico" className="text-base text-amber-950">
            Este informativo ficará visível a qualquer pessoa, sem login, quando a página pública existir. Não inclua dados
            pessoais (telefones, endereços, nomes de crianças) no título, no texto ou na imagem.
          </p>
          <button
            ref={cancelar}
            type="button"
            onClick={() => setPedindo(false)}
            className={`${BOTAO} border border-slate-500 bg-white text-slate-900 hover:bg-slate-100`}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              setMarcado(true);
              setPedindo(false);
            }}
            className={`${BOTAO} bg-blue-900 text-white hover:bg-blue-800`}
          >
            Marcar como público
          </button>
        </div>
      )}
    </div>
  );
}
