// Compara duas medições (linha de base × final) e imprime a tabela em Markdown para o relatório.
//
// Uso: npx tsx scripts/auditoria/comparar.ts <antes.json> <depois.json>
//      npx tsx scripts/auditoria/comparar.ts --tabela <medicoes.json> [prefixo ...]   (um arquivo só: a linha de base)
//
// Recusa (código de saída 1) juntar medições de perfis diferentes. Os números do relatório vêm daqui,
// nunca de digitação. Funciona com qualquer par de arquivos no formato do contrato de medições.
import { readFileSync } from "node:fs";
import { comparar, ErroPerfisDiferentes, tabelaDaBase, tabelaMarkdown } from "./lib/comparacao";
import { lerArquivoMedicoes } from "./lib/medicao";

function principal(argumentos: string[]): number {
  if (argumentos[0] === "--tabela") {
    const [, caminho, ...prefixos] = argumentos;
    if (!caminho) {
      console.error("Uso: npx tsx scripts/auditoria/comparar.ts --tabela <medicoes.json> [prefixo ...]");
      return 2;
    }
    console.log(tabelaDaBase(lerArquivoMedicoes(readFileSync(caminho, "utf8")).medicoes, prefixos));
    return 0;
  }

  const [caminhoAntes, caminhoDepois] = argumentos;
  if (!caminhoAntes || !caminhoDepois) {
    console.error("Uso: npx tsx scripts/auditoria/comparar.ts <antes.json> <depois.json>");
    return 2;
  }

  try {
    const antes = lerArquivoMedicoes(readFileSync(caminhoAntes, "utf8"));
    const depois = lerArquivoMedicoes(readFileSync(caminhoDepois, "utf8"));
    const { linhas, alertas } = comparar(antes, depois);
    for (const alerta of alertas) console.error(`AVISO (registrar no relatório): ${alerta}`);
    console.log(tabelaMarkdown(linhas));
    return 0;
  } catch (erro) {
    if (erro instanceof ErroPerfisDiferentes) {
      console.error(erro.message);
      return 1;
    }
    throw erro;
  }
}

process.exitCode = principal(process.argv.slice(2));
