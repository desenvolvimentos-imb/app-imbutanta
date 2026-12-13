"use client";
// Aviso da tela "Meus dados" (limite, falha, identidade confirmada). Leva o foco para o aviso quando ele aparece, para o leitor de tela anunciá-lo e
// para quem usa só teclado continuar dali (contracts/rotas.md §5).
import { useEffect, useRef } from "react";

export function AlertaMeusDados({ texto, tipo }: { texto: string; tipo: "erro" | "info" }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  const classes =
    tipo === "erro"
      ? "border-erro bg-erro-fundo text-erro-texto"
      : "border-marca bg-marca-clara text-marca";
  return (
    <p
      id="alerta-meus-dados"
      ref={ref}
      tabIndex={-1}
      role={tipo === "erro" ? "alert" : "status"}
      className={`rounded-controle border p-3 text-base focus:outline-3 focus:outline-offset-2 focus:outline-marca ${classes}`}
    >
      {texto}
    </p>
  );
}
