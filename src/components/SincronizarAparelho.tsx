"use client";
// Uma vez por carga do app logado: confere este aparelho com a permissão do navegador. Se a pessoa desligou as notificações nas configurações, o aparelho passa a "desativado";
// se o endereço era de outra conta (alguém entrou com outra pessoa neste aparelho), a linha dela é removida. Nunca pede autorização (feature 015, RF-033/RF-034).
import { useEffect } from "react";
import { sincronizarAparelho } from "@/app/(app)/conta/notificacoes/actions";
import { enderecoAtual } from "@/lib/notificacoes/aparelho-cliente";

export function SincronizarAparelho() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    let cancelado = false;
    (async () => {
      try {
        const endereco = await enderecoAtual();
        if (endereco && !cancelado) await sincronizarAparelho(endereco, Notification.permission);
      } catch {
        /* sem service worker ativo: nada a conferir */
      }
    })();
    return () => {
      cancelado = true;
    };
  }, []);
  return null;
}
