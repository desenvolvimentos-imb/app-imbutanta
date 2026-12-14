"use client";
// Capa em miniatura do item da lista. Se a imagem demorar ou falhar, o item continua completo, sem a imagem e sem
// aviso de erro (a capa é um enfeite da lista; a descrição está na leitura completa).
import { useState } from "react";

export function MiniaturaEstudo({ estudoId, imagemId, alt }: { estudoId: string; imagemId: string; alt: string }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagem protegida por sessão, servida pela rota autenticada com cache HTTP
    <img
      src={`/estudos/${estudoId}/imagem/${imagemId}?t=miniatura`}
      alt={alt}
      width={96}
      height={96}
      loading="lazy"
      onError={() => setFalhou(true)}
      className="moldura-de-foto size-20 shrink-0 rounded-controle border border-borda object-cover sm:size-24"
    />
  );
}
