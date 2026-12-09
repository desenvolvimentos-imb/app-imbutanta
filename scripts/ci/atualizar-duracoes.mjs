// Refaz `.github/duracoes-e2e.json` (usado para equilibrar os fragmentos) a partir de resultados reais.
// Aceita resultados do Playwright (`resultado.json`) e/ou `duracoes-fragmento-N.json` (artefatos da CI).
//   gh run download <id> -p "duracoes-fragmento-*" -D /tmp/duracoes
//   node scripts/ci/atualizar-duracoes.mjs /tmp/duracoes/*/duracoes-fragmento-*.json
// Só atualiza os arquivos vistos; os demais mantêm o valor anterior.
import { readFileSync, writeFileSync } from "node:fs";
import { CAMINHO_DURACOES, lerDuracoes, listarE2e } from "./lib/arquivos.mjs";
import { coletarTestes, duracaoPorArquivo } from "./lib/relatorio.mjs";

const entradas = process.argv.slice(2);
if (entradas.length === 0) {
  console.error("uso: node scripts/ci/atualizar-duracoes.mjs <resultado.json|duracoes-fragmento-N.json>...");
  process.exit(2);
}
const atual = lerDuracoes();
const novos = {};
for (const caminho of entradas) {
  const json = JSON.parse(readFileSync(caminho, "utf8"));
  Object.assign(novos, json.suites ? duracaoPorArquivo(coletarTestes(json)) : json.arquivos);
}
const existentes = new Set(listarE2e());
const arquivos = {};
for (const arquivo of [...existentes].sort()) {
  const valor = novos[arquivo] ?? atual.arquivos?.[arquivo];
  if (valor !== undefined) arquivos[arquivo] = valor;
}
const saida = { gerado_em: new Date().toISOString().slice(0, 10), padrao_segundos: atual.padrao_segundos ?? 30, arquivos };
writeFileSync(CAMINHO_DURACOES, JSON.stringify(saida, null, 1) + "\n");
console.log(`${Object.keys(novos).length} arquivos atualizados; ${Object.keys(arquivos).length} no total.`);
