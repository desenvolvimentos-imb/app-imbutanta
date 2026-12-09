// Resumo de um fragmento e2e: tempo, 20 mais lentos e instáveis (feature 018, RF-020 e RF-024).
// Uso: node scripts/ci/resumo-e2e.mjs <resultado.json> [fragmento] [total] [saida-duracoes.json]
// Escreve no GITHUB_STEP_SUMMARY (ou na tela), anota `::warning` para cada teste instável e grava as durações por arquivo.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { coletarTestes, duracaoPorArquivo, instaveis, resumoDoFragmento } from "./lib/relatorio.mjs";

const [caminho, fragmento = "1", total = "1", saidaDuracoes] = process.argv.slice(2);
if (!caminho) {
  console.error("uso: node scripts/ci/resumo-e2e.mjs <resultado.json> [fragmento] [total] [saida-duracoes.json]");
  process.exit(2);
}
const relatorio = JSON.parse(readFileSync(caminho, "utf8"));
const testes = coletarTestes(relatorio);
const texto = resumoDoFragmento({ testes, fragmento, total, duracaoMs: relatorio.stats?.duration ?? 0 });
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, texto);
else console.log(texto);
for (const t of instaveis(testes)) {
  console.log(`::warning title=Teste instável (fragmento ${fragmento})::${t.titulo} [${t.projeto}] em ${t.arquivo} falhou e passou na repetição`);
}
if (saidaDuracoes) writeFileSync(saidaDuracoes, JSON.stringify({ arquivos: duracaoPorArquivo(testes) }, null, 1));
