"use client";
// Mantém o tema certo com o app aberto (028): enquanto a escolha for "Automático", acompanha o aparelho quando ele troca entre
// claro e escuro. O primeiro quadro NÃO depende deste componente (vem do script em linha do <head>, src/lib/tema/script.ts).
import { useEffect } from "react";
import { CHAVE_DO_TEMA, lerEscolha, resolver } from "@/lib/tema/escolha";

export const EVENTO_DO_TEMA = "im-butanta:tema-mudou";

/** Lê a escolha guardada e grava o tema resultante no <html>. Sem localStorage, vale Claro. */
export function aplicarTemaGuardado() {
  let guardado: string | null = null;
  try {
    guardado = localStorage.getItem(CHAVE_DO_TEMA);
  } catch {
    guardado = null;
  }
  const escolha = lerEscolha(guardado);
  document.documentElement.setAttribute("data-tema", resolver(escolha, matchMedia("(prefers-color-scheme: dark)").matches));
  return escolha;
}

export function AplicarTema() {
  useEffect(() => {
    const consulta = matchMedia("(prefers-color-scheme: dark)");
    const reaplicar = () => {
      aplicarTemaGuardado();
    };
    // Reage ao aparelho só enquanto a escolha é Automático; a troca de escolha na Conta também reaplica.
    const aoMudarAparelho = () => {
      let guardado: string | null = null;
      try {
        guardado = localStorage.getItem(CHAVE_DO_TEMA);
      } catch {
        guardado = null;
      }
      if (lerEscolha(guardado) === "automatico") reaplicar();
    };
    consulta.addEventListener("change", aoMudarAparelho);
    window.addEventListener(EVENTO_DO_TEMA, reaplicar);
    return () => {
      consulta.removeEventListener("change", aoMudarAparelho);
      window.removeEventListener(EVENTO_DO_TEMA, reaplicar);
    };
  }, []);
  return null;
}
