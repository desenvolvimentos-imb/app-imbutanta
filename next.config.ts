import type { NextConfig } from "next";

const catalogoE2e = process.env.FOLHA_CATALOGO_E2E;
const buildDaFolha = catalogoE2e === "publicado" || catalogoE2e === "vazio";

const nextConfig: NextConfig = {
  ...(buildDaFolha && {
    distDir: ".next/folha-e2e",
    env: { FOLHA_CATALOGO_E2E: catalogoE2e },
  }),
  // Todas as telas dependem de quem está logado, então são renderizadas a cada requisição.
  // (Os recursos de cache/prerender do Next não ajudam aqui e só adicionam complexidade.)
  // As páginas PÚBLICAS de avisos (/avisos-publicos) também são dinâmicas, de propósito: não ligar
  // `cacheComponents`, `revalidate` nem `use cache`, senão a retirada em até 5 minutos deixa de valer (ADR 0015).
  // Server Actions do editor de estudos recebem imagens já reduzidas (até 10 MB cada, mas na prática algumas centenas
  // de KB); o padrão do Next (1 MB) não comporta uma foto de celular reduzida. Ver decisão T077.
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
  // Feature 027: o ministério passou a ter três abas (Escalas, Equipe e Ajustes). Os endereços das telas que deixaram de existir
  // seguem funcionando por redirecionamento temporário; a tela de destino decide, como sempre, quem a vê ("não encontrado" para
  // quem não gere). A query (`?passadas=1`, `?mes=`) passa junto. Ver specs/027-reorganizar-ministerio/contracts/rotas.md.
  async redirects() {
    const m = "/ministerios/:id";
    return [
      { source: `${m}/escalas`, destination: m, permanent: false },
      { source: `${m}/funcoes`, destination: `${m}/equipe`, permanent: false },
      { source: `${m}/louvor`, destination: m, permanent: false },
      { source: `${m}/louvor/cadastros`, destination: `${m}/equipe`, permanent: false },
      { source: `${m}/louvor/conferencia`, destination: `${m}/resultado?visao=conferencia`, permanent: false },
      { source: `${m}/louvor/relatorio`, destination: `${m}/resultado?visao=relatorio`, permanent: false },
      { source: `${m}/louvor/limitacoes`, destination: `${m}/resultado?visao=limitacoes`, permanent: false },
    ];
  },
  turbopack: {
    ...(buildDaFolha && {
      resolveAlias: { "@/lib/biblia/publicado": "./tests/e2e/apoio/catalogo-folha.ts" },
    }),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
