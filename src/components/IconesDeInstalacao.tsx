// Desenhos dos botões que a pessoa precisa achar no aparelho (feature 025, RF-013). SVG próprio, na cor do texto. O desenho é decorativo: o NOME do botão vem
// sempre escrito ao lado (RF-032), por isso `aria-hidden`.
import type { ReactNode } from "react";
import type { IconeId } from "@/lib/instalacao/guias";

const DESENHOS: Record<IconeId, ReactNode> = {
  compartilhar: (
    <>
      <path d="M12 15V4M8.5 7.5 12 4l3.5 3.5" />
      <path d="M7 10.5H6.5A1.5 1.5 0 0 0 5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5H17" />
    </>
  ),
  tres_pontos: (
    <>
      <circle cx="12" cy="5.5" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
      <circle cx="12" cy="18.5" r="1.4" />
    </>
  ),
  tres_linhas: <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />,
  adicionar_a_tela: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3.5" />
      <path d="M12 8.5v7M8.5 12h7" />
    </>
  ),
  instalar: (
    <>
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
      <path d="M5 19.5h14" />
    </>
  ),
  abrir_no_navegador: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  icone_do_app: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <path d="M8.5 15.5V9.5l3.5 3 3.5-3v6" />
    </>
  ),
};

export function IconeDeInstalacao({ id, tamanho = 26 }: { id: IconeId; tamanho?: number }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {DESENHOS[id]}
    </svg>
  );
}
