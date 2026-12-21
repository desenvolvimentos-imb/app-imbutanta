import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";
import { URL_YOUTUBE_FALSO } from "./tests/e2e/ajuda/youtube";

// Testes ponta a ponta em tela de celular (mobile-first, constituição princípio I) e, só para os arquivos
// `*.computador.spec.ts`, em tela de computador (funcionalidade 012). Os testes existentes seguem só no celular,
// para não dobrar o tempo da CI.
// Exigem o Supabase local rodando (`npx supabase start`) e o app em http://localhost:3000.
// PADRÃO: os testes rodam contra o BUILD DE PRODUÇÃO (`npm run start`), na CI e na máquina local. O servidor de
// desenvolvimento compila cada tela na 1ª visita e estoura o tempo dos testes (1,9 h e dezenas de falhas falsas, contra
// ~12 min em produção). Só `E2E_DEV=1` (`npm run test:e2e:dev`) volta ao servidor de desenvolvimento, de propósito.
// O jeito normal de rodar é `npm run test:e2e` (faz o build e escolhe as áreas; ver scripts/e2e-local.mjs e o README).
// O teste `tests/unit/e2e-padrao-producao.test.ts` impede que este padrão seja desfeito sem querer.
const producao = !process.env.E2E_DEV;
const pastaDoBuild = process.env.FOLHA_CATALOGO_E2E ? ".next/folha-e2e" : ".next";
if (producao && !process.env.CI && !existsSync(`${pastaDoBuild}/BUILD_ID`)) {
  throw new Error("Não há build de produção. Rode `npm run test:e2e` (faz o build sozinho) ou `npm run build` antes do `playwright test`.");
}

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false, // os testes compartilham o mesmo banco local
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  // Em CI: anotações no PR (github) + JSON para o resumo de tempos, dos 20 mais lentos e dos testes instáveis (scripts/ci).
  reporter: process.env.CI ? [["github"], ["json", { outputFile: process.env.FOLHA_CATALOGO_E2E ? `resultados-ci/catalogo-${process.env.FOLHA_CATALOGO_E2E}.json` : "resultados-ci/resultado.json" }]] : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] }, testIgnore: /\.computador\.spec\.ts$/ },
    // Chromium, que já é o navegador instalado na CI: nenhum download novo.
    { name: "computador", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } }, testMatch: /\.computador\.spec\.ts$/ },
  ],
  webServer: [
    {
      // Em CI o servidor é o build de produção (o passo "Build" do ci.yml roda antes): mais rápido que o
      // servidor de desenvolvimento e mais perto do que vai ao ar. Local continua `npm run dev` (recarga ao editar).
      // As duas variáveis apontam as consultas ao YouTube (feitas pelo SERVIDOR do app) para o servidor falso abaixo.
      command: producao ? "npm run start" : "npm run dev",
      url: "http://localhost:3000",
      reuseExistingServer: !producao, // em produção sobe o próprio servidor: reaproveitar um `npm run dev` aberto falsearia o resultado
      timeout: 120_000,
      env: {
        YOUTUBE_OEMBED_URL: `${URL_YOUTUBE_FALSO}/oembed`,
        YOUTUBE_IMAGENS_URL: URL_YOUTUBE_FALSO,
        // Notificações no aparelho (015): o envio é falso (sem rede, sem chaves) e só aceita endereços fictícios.
        NOTIFICACOES_ENVIADOR_DE_TESTE: "1",
      },
    },
    {
      // O "YouTube" dos testes: responde só ao que o app usa (verificação e imagem de pré-visualização).
      command: "npx tsx tests/e2e/apoio/youtube-falso.ts",
      url: `${URL_YOUTUBE_FALSO}/__requisicoes`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
