// Manifesto do PWA: permite instalar o app na tela inicial do celular.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "IM Butantã - Igreja Metodista no Butantã",
    short_name: "IM Butantã",
    description: "Escalas, informativos e estudos da Igreja Metodista no Butantã.",
    lang: "pt-BR",
    start_url: "/inicio",
    scope: "/",
    display: "standalone",
    // Mesmas cores do guia visual: fundo de abertura creme e barra do sistema na cor de marca (ADR 0030).
    background_color: "#f6f3ee",
    theme_color: "#2c5663",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
