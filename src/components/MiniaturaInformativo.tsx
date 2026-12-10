"use client";
// Miniatura do item da lista. Se a imagem demorar ou falhar, o item continua completo, sem a imagem e
// sem aviso de erro (a imagem é um enfeite da lista; a descrição está na leitura completa).
import { useState } from "react";

/** `base`: o endereço-base da rota de imagem (padrão: a interna, protegida por sessão; a pública passa `/informativos-publicos`). */
export function MiniaturaInformativo({
  id,
  versao,
  alt,
  base = "/informativos",
}: {
  id: string;
  versao: string | null;
  alt: string;
  base?: string;
}) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return null;
  const v = versao ? `&v=${encodeURIComponent(versao)}` : "";
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagem servida por rota própria (interna ou pública), com cache HTTP
    <img
      src={`${base}/${id}/imagem?t=miniatura${v}`}
      alt={alt}
      width={96}
      height={96}
      loading="lazy"
      onError={() => setFalhou(true)}
      className="size-20 shrink-0 rounded-controle border border-borda object-cover sm:size-24"
    />
  );
}
