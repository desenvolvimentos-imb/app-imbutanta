"use client";
// Miniatura do item da lista. Se a imagem demorar ou falhar, o item continua completo, sem a imagem e
// sem aviso de erro (a imagem é um enfeite da lista; a descrição está na leitura completa).
import { useState } from "react";

export function MiniaturaInformativo({ id, versao, alt }: { id: string; versao: string | null; alt: string }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return null;
  const v = versao ? `&v=${encodeURIComponent(versao)}` : "";
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagem protegida por sessão, servida pela rota autenticada
    <img
      src={`/informativos/${id}/imagem?t=miniatura${v}`}
      alt={alt}
      width={96}
      height={96}
      loading="lazy"
      onError={() => setFalhou(true)}
      className="size-24 shrink-0 rounded border border-slate-300 object-cover"
    />
  );
}
