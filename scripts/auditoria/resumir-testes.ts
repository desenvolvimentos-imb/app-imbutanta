// Guarda no repositório o RESUMO (arquivos, segundos e contagens) de uma rodada local de testes
// (feature 009; contrato de medições, item 6). O relatório bruto fica em `.auditoria-local/` (não vai para o Git).
//
//   npx tsx scripts/auditoria/resumir-testes.ts --playwright <relatorio.json> --nome e2e-start
//   npx tsx scripts/auditoria/resumir-testes.ts --vitest <relatorio.json> --nome unitarios
//   opções: --saida <arquivo.json> (padrão: docs/auditoria/medicoes/testes-locais.json), --nota "<texto>"
//
// O arquivo de saída acumula as rodadas por nome: rodar de novo com o mesmo nome substitui aquela rodada.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { RAIZ } from "./lib/banco-local";
import { resumirPlaywright, resumirVitest, type Rodada } from "./lib/testes";

type Arquivo = { rodadas: Record<string, Rodada & { nota?: string }> };

function principal(): void {
  const argv = process.argv.slice(2);
  const valor = (nome: string) => (argv.includes(nome) ? argv[argv.indexOf(nome) + 1] : undefined);
  const nome = valor("--nome");
  const playwright = valor("--playwright");
  const vitest = valor("--vitest");
  if (!nome || (!playwright && !vitest)) {
    throw new Error("Uso: resumir-testes.ts (--playwright <json> | --vitest <json>) --nome <rótulo> [--saida <arquivo>] [--nota <texto>]");
  }

  const rodada = playwright
    ? resumirPlaywright(JSON.parse(readFileSync(path.resolve(RAIZ, playwright), "utf8")))
    : resumirVitest(JSON.parse(readFileSync(path.resolve(RAIZ, vitest!), "utf8")), RAIZ);

  const saida = path.resolve(RAIZ, valor("--saida") ?? "docs/auditoria/medicoes/testes-locais.json");
  const arquivo: Arquivo = existsSync(saida) ? (JSON.parse(readFileSync(saida, "utf8")) as Arquivo) : { rodadas: {} };
  const nota = valor("--nota");
  arquivo.rodadas[nome] = { ...rodada, ...(nota ? { nota } : {}) };
  mkdirSync(path.dirname(saida), { recursive: true });
  writeFileSync(saida, `${JSON.stringify(arquivo, null, 2)}\n`);

  console.log(`${nome}: ${rodada.testes} testes em ${rodada.arquivos} arquivos, ${rodada.duracaoS} s, ${rodada.falharam} falha(s), ${rodada.pulados} pulado(s)`);
  for (const a of rodada.porArquivoS.slice(0, 5)) console.log(`  ${String(a.segundos).padStart(6)} s  ${a.arquivo}`);
  console.error(`Resumo gravado em ${path.relative(RAIZ, saida)}.`);
}

try {
  principal();
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
}
