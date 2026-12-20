"use client";
// Ao abrir o leitor a partir de uma referência, rola até o primeiro versículo destacado (`data-em-foco`). Não renderiza nada.
import { useEffect } from "react";

export function RolarParaTrecho() {
  useEffect(() => {
    const alvo = document.querySelector<HTMLElement>("[data-em-foco='true']");
    if (!alvo) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    alvo.scrollIntoView({ block: "center", behavior: reduzido ? "auto" : "smooth" });
  }, []);
  return null;
}
