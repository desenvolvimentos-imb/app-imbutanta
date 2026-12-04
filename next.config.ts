import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Todas as telas dependem de quem está logado, então são renderizadas a cada requisição.
  // (Os recursos de cache/prerender do Next não ajudam aqui e só adicionam complexidade.)
  // As páginas PÚBLICAS de informativos (/informativos-publicos) também são dinâmicas, de propósito: não ligar
  // `cacheComponents`, `revalidate` nem `use cache`, senão a retirada em até 5 minutos deixa de valer (ADR 0015).
  // Server Actions do editor de estudos recebem imagens já reduzidas (até 10 MB cada, mas na prática algumas centenas
  // de KB); o padrão do Next (1 MB) não comporta uma foto de celular reduzida. Ver decisão T077.
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
