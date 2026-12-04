// Registrador de chamadas do SERVIDOR ao Supabase (feature 009; contrato de medições, item 4).
//
// Pré-carga do Node, usada SÓ durante a medição:
//   NODE_OPTIONS="--require ./scripts/auditoria/contar-chamadas.cjs" npm run start
//
// O que valeu para esta versão (Next 16.4, guia `01-app/03-api-reference/06-cli/next.md`):
//  - `next start` aceita argumentos do Node por `NODE_OPTIONS` ("Passing Node.js arguments" no guia),
//    então a pré-carga roda antes de o Next carregar e envolve o `fetch` global.
//  - O Next também "remenda" o `fetch` (cache e deduplicação de chamadas iguais na mesma renderização).
//    O remendo guarda o `fetch` que já existia, isto é, ESTE: só passam por aqui as chamadas que de
//    fato saem para a rede. É isso que se quer contar (a deduplicação do Next já é um ganho real).
//  - `next analyze --output --snapshot <nome>` grava a análise de pacotes sem subir servidor e
//    `next analyze export --snapshot <nome>` a lê (usado em `medir-tamanho`).
//
// O registro NUNCA guarda corpo nem cabeçalhos (nenhum token entra): só `{ metodo, caminho, inicio, fim }`.
// `inicio` e `fim` são o relógio do sistema em milissegundos (com fração), o mesmo que o navegador usa
// em `performance.timeOrigin + ...`, para casar a janela de cada página. `fim` é a chegada da RESPOSTA
// (cabeçalhos), que é quando o código que espera por ela pode seguir.
"use strict";

// O Node só aceita uma pré-carga (`--require`) em CommonJS, então `require` é obrigatório neste arquivo.
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { performance } = require("node:perf_hooks");

const ARQUIVO = process.env.AUDITORIA_CHAMADAS || path.join(os.tmpdir(), "imbutanta-chamadas.jsonl");

// Só as chamadas ao Supabase (Auth, tabelas e funções, armazenamento e funções de borda).
const CAMINHO_DO_SUPABASE = /^\/(auth|rest|storage|functions)\/v1\//;
// Parâmetros de consulta que parecem credencial: ficam fora do registro, por descuido que seja.
const PARAMETRO_SECRETO = /^(apikey|access_token|refresh_token|token|authorization|password|secret)$/i;

const agora = () => performance.timeOrigin + performance.now();

function caminhoSemSegredos(url) {
  const consulta = url.search.replace(/^\?/, "");
  if (!consulta) return url.pathname;
  const restante = consulta.split("&").filter((par) => !PARAMETRO_SECRETO.test(par.split("=")[0]));
  return restante.length > 0 ? `${url.pathname}?${restante.join("&")}` : url.pathname;
}

function descrever(entrada, opcoes) {
  try {
    const eRequisicao = typeof entrada === "object" && entrada !== null && !(entrada instanceof URL) && "url" in entrada;
    const url = new URL(typeof entrada === "string" ? entrada : entrada instanceof URL ? entrada.href : entrada.url);
    if (!CAMINHO_DO_SUPABASE.test(url.pathname)) return null;
    const metodo = (opcoes && opcoes.method) || (eRequisicao && entrada.method) || "GET";
    return { metodo: String(metodo).toUpperCase(), caminho: caminhoSemSegredos(url) };
  } catch {
    return null; // URL relativa ou estranha: não é chamada ao Supabase
  }
}

const fetchOriginal = globalThis.fetch;

if (typeof fetchOriginal === "function") {
  globalThis.fetch = async function fetchRegistrado(entrada, opcoes) {
    const chamada = descrever(entrada, opcoes);
    if (!chamada) return fetchOriginal.call(this, entrada, opcoes);

    const inicio = agora();
    try {
      return await fetchOriginal.call(this, entrada, opcoes);
    } finally {
      try {
        fs.appendFileSync(ARQUIVO, `${JSON.stringify({ ...chamada, inicio, fim: agora() })}\n`);
      } catch {
        // Medir não pode derrubar o servidor: se o registro falhar, a chamada segue normalmente.
      }
    }
  };
}
