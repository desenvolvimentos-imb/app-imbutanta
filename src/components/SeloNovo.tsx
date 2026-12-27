"use client";
// O selo "Novo" e quem o apaga (035). A lista mostra o selo do que foi publicado há até sete dias (o banco diz) e que ainda não foi aberto NESTE
// aparelho; a tela de leitura marca como aberto. Sem armazenamento no navegador, o selo segue só a data, como antes.
import { useEffect, useSyncExternalStore } from "react";
import { Etiqueta } from "@/components/base/Etiqueta";
import { CHAVE_ABERTOS, comAberto, EVENTO_ABERTOS, lerAbertos } from "@/lib/novidade";

function assinar(aoMudar: () => void) {
  window.addEventListener(EVENTO_ABERTOS, aoMudar);
  window.addEventListener("storage", aoMudar);
  return () => {
    window.removeEventListener(EVENTO_ABERTOS, aoMudar);
    window.removeEventListener("storage", aoMudar);
  };
}

function guardados(): string | null {
  try {
    return localStorage.getItem(CHAVE_ABERTOS);
  } catch {
    return null;
  }
}

export function SeloNovo({ id }: { id: string }) {
  const jaAberto = useSyncExternalStore(assinar, () => id in lerAbertos(guardados()), () => false);
  return jaAberto ? null : <Etiqueta tom="sucesso">Novo</Etiqueta>;
}

export function MarcarAberto({ id }: { id: string }) {
  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_ABERTOS, JSON.stringify(comAberto(lerAbertos(guardados()), id, Date.now())));
      window.dispatchEvent(new Event(EVENTO_ABERTOS));
    } catch {
      // Navegação privativa restrita: o selo só não some.
    }
  }, [id]);
  return null;
}
