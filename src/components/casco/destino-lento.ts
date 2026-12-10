"use client";
// Ponte entre quem vê a navegação (SinalDeNavegacao, no layout raiz) e quem desenha o esqueleto (ConteudoDoCasco, dentro do casco):
// o endereço de destino de uma navegação que já passou de ~150 ms, ou nulo. Um valor só, na memória da página; nada é guardado.
import { useSyncExternalStore } from "react";

let destino: string | null = null;
const ouvintes = new Set<() => void>();

export function definirDestinoLento(novo: string | null) {
  if (novo === destino) return;
  destino = novo;
  ouvintes.forEach((o) => o());
}

export function useDestinoLento(): string | null {
  return useSyncExternalStore(
    (aoMudar) => {
      ouvintes.add(aoMudar);
      return () => ouvintes.delete(aoMudar);
    },
    () => destino,
    () => null,
  );
}
