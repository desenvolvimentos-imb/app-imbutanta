// Ícones do app: SVG próprio, sem biblioteca e sem emoji (funcionalidade 021, ADR 0030). Cada um é desenhado em 24×24 com traço
// de 1,75 px, arredondado, na cor do texto ao redor (`currentColor`), e fica escondido do leitor de tela: um ícone NUNCA é o único
// jeito de entender algo. Botão só com ícone leva `aria-label` no botão, não aqui.
import type { ReactNode } from "react";

const DESENHOS = {
  casa: (
    <>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M5.5 9.7V19a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.7" />
      <path d="M10 20v-5.5h4V20" />
    </>
  ),
  lupa: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </>
  ),
  calendario: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  avisos: (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h10A1.5 1.5 0 0 1 17 5.5V19a1.5 1.5 0 0 0 1.5 1.5h0A1.5 1.5 0 0 0 20 19V9h-3" />
      <path d="M17 20.5H6A2 2 0 0 1 4 18.5v-13" />
      <path d="M8 8.5h5.5M8 12h5.5M8 15.5h3.5" />
    </>
  ),
  livro: (
    <>
      <path d="M12 6.5C10.4 5.2 8.3 4.5 5.5 4.5H4v13.8h1.5c2.8 0 4.9.6 6.5 1.9 1.6-1.3 3.7-1.9 6.5-1.9H20V4.5h-1.5c-2.8 0-4.9.7-6.5 2Z" />
      <path d="M12 6.5v13.7" />
    </>
  ),
  // Bíblia: livro fechado com cruz, para o atalho do cabeçalho não se confundir com os Estudos (livro aberto).
  biblia: (
    <>
      <path d="M6 3.5h12.5v17H6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" />
      <path d="M4 18.5a2 2 0 0 1 2-2h12.5M11.5 6.5v7M9 9h5" />
    </>
  ),
  pessoas: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M2.8 19.5c.4-3.2 2.9-5.2 6.2-5.2s5.8 2 6.2 5.2" />
      <path d="M16 5.3a3.4 3.4 0 0 1 0 6.4M17.6 14.6c2.2.5 3.6 2.2 3.9 4.9" />
    </>
  ),
  sino: (
    <>
      <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.6 2H4.4Z" />
      <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  mais: <path d="M12 5v14M5 12h14" />,
  seta: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  voltar: <path d="M19.5 12h-15M10.5 5.5 4 12l6.5 6.5" />,
  confirmar: <path d="m4.5 12.5 5 5 10-11" />,
  fechar: <path d="m6 6 12 12M18 6 6 18" />,
  ajuda: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.3 9.4a2.8 2.8 0 0 1 5.4.9c0 1.9-2.7 2.3-2.7 4" />
      <path d="M12 17.3v.2" />
    </>
  ),
  relogio: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </>
  ),
  alerta: (
    <>
      <path d="M12 4.2 2.8 19.6a1 1 0 0 0 .9 1.4h16.6a1 1 0 0 0 .9-1.4Z" />
      <path d="M12 10v4.5M12 17.5v.2" />
    </>
  ),
  informacao: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.8v.2" />
    </>
  ),
  olho: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  "olho-cortado": (
    <>
      <path d="M9.9 5.7A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.3M6.4 7.4C3.9 9.1 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.5 0 2.8-.4 4-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3.5 3.5l17 17" />
    </>
  ),
  "sem-conexao": (
    <>
      <path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.6v.4" />
      <path d="M3 3l18 18" />
    </>
  ),
  enquete: (
    <>
      <rect x="3.5" y="4" width="17" height="16.5" rx="3" />
      <path d="m7.5 9.5 1.5 1.5 2.5-3M7.5 15.5l1.5 1.5 2.5-3M14.5 9.5H17M14.5 15.5H17" />
    </>
  ),
  // Usados nas telas do Louvor (regras, diferenças e teste): no lugar dos símbolos e emojis soltos.
  cadeado: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  pausa: <path d="M9 5.5v13M15 5.5v13" />,
  tocar: <path d="M8 5.5v13l10-6.5Z" />,
  editar: (
    <>
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Z" />
      <path d="m13.5 6.5 4 4" />
    </>
  ),
  menos: <path d="M5 12h14" />,
  // Tipos de evento da Agenda (028): cruz (culto) e estrela (evento especial); `pessoas`, `livro` e `calendario` já existiam.
  cruz: <path d="M12 3.5v17M6.5 9h11" />,
  estrela: <path d="m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8Z" />,
  // Contato por WhatsApp (028): balão com fone, desenho próprio no traço do app (não é o logotipo da marca).
  whatsapp: (
    <>
      <path d="M4 20l1.2-4.1A8.2 8.2 0 1 1 8.3 18.9Z" />
      <path d="M9.4 8.6c0 2.6 2.6 5.4 5.2 5.4l1-1.3-1.9-1.2-.9.7a3.9 3.9 0 0 1-1.8-1.8l.7-.9-1.2-1.9Z" />
    </>
  ),
  trocar: <path d="M4 8h14.5M15 4.5 18.5 8 15 11.5M20 16H5.5M9 12.5 5.5 16 9 19.5" />,
} satisfies Record<string, ReactNode>;

export type NomeDoIcone = keyof typeof DESENHOS;

export function Icone({ nome, tamanho = 20, className }: { nome: NomeDoIcone; tamanho?: 20 | 22 | 24; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className ?? ""}`.trim()}
    >
      {DESENHOS[nome]}
    </svg>
  );
}
