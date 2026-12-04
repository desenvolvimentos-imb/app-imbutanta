// Peso dos pacotes de JavaScript do navegador por rota (feature 009; contrato de medições, item 5).
//
//   npx tsx scripts/auditoria/medir-pacotes.ts                          # roda o `next analyze` e mostra o resumo
//   npx tsx scripts/auditoria/medir-pacotes.ts --saida <medicoes.json>  # acrescenta as medições a um arquivo já criado pelo medir-telas
//   opções: --nome <instantaneo> (padrão: auditoria-009), --rota <rota> (mostra quem pesa naquela rota)
//
// Roda `next analyze --output --snapshot <nome>` (grava a análise em `.next/diagnostics/analyze`, sem subir
// servidor e sem instalar nada) e lê o resultado com `next analyze export`. Pare o servidor de desenvolvimento
// antes: os dois usam a pasta `.next`.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { RAIZ } from "./lib/banco-local";
import { gravarMedicoes } from "./lib/gravar";
import { medicaoExata, type Medicao } from "./lib/medicao";
import { pesoPorPacote, pesoPorRota, type PesoDaRota, type Registro } from "./lib/pacotes";

const NEXT = path.join(RAIZ, "node_modules", "next", "dist", "bin", "next");
const LOCAL = path.join(RAIZ, ".auditoria-local", "pistas");

/** A rota do Next de cada tela medida (a mesma divisão do `lib/telas.ts`). */
const ROTA_DA_TELA: Record<string, string> = {
  inicio: "/inicio",
  "inicio-admin": "/inicio",
  escalas: "/minhas-escalas",
  "escalas-lider": "/ministerios/[id]/escalas",
  disponibilidade: "/disponibilidade",
  louvor: "/ministerios/[id]/louvor",
  informativos: "/informativos",
  publica: "/informativos-publicos",
  entrada: "/entrar",
};

function rodar(args: string[], saida?: "texto"): string {
  const r = spawnSync(process.execPath, [NEXT, ...args], { cwd: RAIZ, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`next ${args.join(" ")} falhou (código ${r.status}):\n${r.stderr || r.stdout}`);
  return saida === "texto" ? r.stdout : "";
}

function lerRegistros(nome: string): Registro[] {
  rodar(["analyze", "--output", "--snapshot", nome]);
  const jsonl = rodar(["analyze", "export", "--snapshot", nome], "texto");
  mkdirSync(LOCAL, { recursive: true });
  writeFileSync(path.join(LOCAL, "analyze.jsonl"), jsonl);
  return jsonl.split("\n").filter(Boolean).map((l) => JSON.parse(l) as Registro);
}

function medicoesDe(pesos: readonly PesoDaRota[]): Medicao[] {
  const base = (id: string) => ({ id, area: "codigo", unidade: "bytes", ambiente: "repositorio", nota: "tamanho comprimido estimado pelo `next analyze`; o baixado de fato é `bytesJs` das telas" });
  const medicoes: Medicao[] = [];
  const porRota = new Map(pesos.map((p) => [p.rota, p]));
  for (const [tela, rota] of Object.entries(ROTA_DA_TELA)) {
    const peso = porRota.get(rota);
    if (!peso) throw new Error(`A rota ${rota} (tela ${tela}) não está na análise do Next.`);
    medicoes.push(medicaoExata(base(`codigo.pacotes.primeiroCarregamento.${tela}`), peso.totalGz));
  }
  const compartilhado = Math.max(...pesos.map((p) => p.compartilhadoGz));
  const maior = [...pesos].sort((a, b) => b.totalGz - a.totalGz)[0];
  medicoes.push(medicaoExata(base("codigo.pacotes.compartilhado"), compartilhado));
  medicoes.push(medicaoExata(base("codigo.pacotes.maiorRota"), maior.totalGz));
  return medicoes;
}

function principal(): void {
  const argv = process.argv.slice(2);
  const valor = (nome: string) => (argv.includes(nome) ? argv[argv.indexOf(nome) + 1] : undefined);
  const registros = lerRegistros(valor("--nome") ?? "auditoria-009");
  const pesos = pesoPorRota(registros).sort((a, b) => b.totalGz - a.totalGz);

  console.log("rota                                                           compartilhado(gz)  total(gz)  arquivos");
  for (const p of pesos.slice(0, 8)) console.log(`${p.rota.padEnd(62)} ${String(p.compartilhadoGz).padStart(16)} ${String(p.totalGz).padStart(10)} ${String(p.arquivos).padStart(8)}`);
  console.log("...");
  for (const rota of new Set(Object.values(ROTA_DA_TELA))) {
    const p = pesos.find((x) => x.rota === rota);
    if (p) console.log(`${p.rota.padEnd(62)} ${String(p.compartilhadoGz).padStart(16)} ${String(p.totalGz).padStart(10)} ${String(p.arquivos).padStart(8)}`);
  }

  const alvo = valor("--rota") ?? pesos[0].rota;
  console.log(`\nQuem pesa em ${alvo}:`);
  for (const p of pesoPorPacote(registros, alvo).slice(0, 8)) console.log(`  ${String(p.gz).padStart(8)} gz ${String(p.bruto).padStart(8)} bruto  ${p.pacote}`);

  const saida = valor("--saida");
  if (saida) {
    const arquivo = path.resolve(RAIZ, saida);
    if (!existsSync(arquivo)) throw new Error(`${saida} ainda não existe: rode primeiro o medir-telas.ts --saida (ele cria o arquivo com o perfil).`);
    const medicoes = medicoesDe(pesos);
    gravarMedicoes(arquivo, medicoes);
    console.error(`${medicoes.length} medições de pacotes gravadas em ${saida}.`);
  }
}

try {
  principal();
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
}
