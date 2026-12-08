"use client";
// Aviso da tela "Meus dados" (limite, falha, identidade confirmada). Leva o foco para o aviso quando ele aparece, para o leitor de tela anunciá-lo e
// para quem usa só teclado continuar dali (contracts/rotas.md §5).
import { useEffect, useRef } from "react";

export function AvisoMeusDados({ texto, tipo }: { texto: string; tipo: "erro" | "info" }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  const classes =
    tipo === "erro"
      ? "border-red-800 bg-red-50 text-red-900"
      : "border-blue-900 bg-blue-50 text-blue-950";
  return (
    <p
      id="aviso-meus-dados"
      ref={ref}
      tabIndex={-1}
      role={tipo === "erro" ? "alert" : "status"}
      className={`rounded-lg border p-3 text-base focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 ${classes}`}
    >
      {texto}
    </p>
  );
}
