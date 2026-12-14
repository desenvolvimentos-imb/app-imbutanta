import type { Metadata, Viewport } from "next";
import { Figtree, Montserrat } from "next/font/google";
import "./globals.css";
import { AplicarTema } from "@/components/AplicarTema";
import { SinalDeNavegacao } from "@/components/casco/SinalDeNavegacao";
import { RegistrarServiceWorker } from "@/components/RegistrarServiceWorker";
import { SCRIPT_DO_TEMA } from "@/lib/tema/script";

// Fontes da identidade (ADR 0030). O `next/font` baixa os arquivos NO BUILD e os serve junto com o próprio app: o navegador de
// quem usa o app não faz nenhum pedido ao Google (privacidade) e não há custo (constituição VI). O subconjunto `latin` cobre os
// acentos do português; `display: swap` mostra o texto na fonte do aparelho enquanto a nossa chega, com a fonte de reserva
// ajustada para o texto não saltar. Montserrat só nos pesos 700 e 800 (títulos e números); Figtree no corpo.
const fonteTitulo = Montserrat({ weight: ["700", "800"], subsets: ["latin"], display: "swap", variable: "--fonte-titulo" });
const fonteCorpo = Figtree({ subsets: ["latin"], display: "swap", variable: "--fonte-corpo" });

export const metadata: Metadata = {
  title: { default: "IM Butantã", template: "%s | IM Butantã" },
  description: "Escalas, avisos e estudos da Igreja Metodista no Butantã.",
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  // Mesma cor de marca do manifesto: a barra do navegador e do aparelho acompanham a identidade.
  themeColor: "#2c5663",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // `data-tema` nasce "claro" e o script do <head> o acerta antes da primeira pintura (028); por isso o aviso de hidratação é desligado aqui.
    <html lang="pt-BR" data-tema="claro" suppressHydrationWarning className={`h-full antialiased ${fonteTitulo.variable} ${fonteCorpo.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_DO_TEMA }} />
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <SinalDeNavegacao />
        <RegistrarServiceWorker />
        <AplicarTema />
      </body>
    </html>
  );
}
