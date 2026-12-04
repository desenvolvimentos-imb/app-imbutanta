// Tamanho do código, dependências e peso de contexto (feature 009; contrato de medições, itens 5 e 7).
//
//   npx tsx scripts/auditoria/medir-tamanho.ts                          # mostra o resumo (nada é gravado)
//   npx tsx scripts/auditoria/medir-tamanho.ts --saida <medicoes.json>  # acrescenta as medições a um arquivo já criado pelo medir-telas
//   npx tsx scripts/auditoria/medir-tamanho.ts --bruto                  # grava os detalhes em .auditoria-local/tamanho.json
//
// Lê o que o Git conhece (arquivos versionados e os novos ainda não ignorados), então `node_modules`, `.next`
// e `.auditoria-local` ficam de fora sem lista de exceções. Arquivo binário e `package-lock.json` não
// entram (o lock é gerado e inflaria "linhas" sem ser algo que alguém leia), nem as medições gravadas em
// `docs/auditoria/medicoes/` (o JSON que este instrumento ajuda a escrever não pode contar como código).
//
// A área "auditoria" (instrumentos, relatório e esta especificação) aparece na tabela por área, mas fica FORA do
// total e do ranking de maiores arquivos: ela só cresce com o trabalho da auditoria e esconderia o que mudou no projeto.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { RAIZ } from "./lib/banco-local";
import { AREAS, TAREFAS_TIPICAS } from "./lib/areas";
import { gravarMedicoes } from "./lib/gravar";
import { medicaoExata, type BaseDeMedicao, type Medicao } from "./lib/medicao";
import { compararLeitura, contarLinhas, maioresArquivos, somarPorArea, totaisDe, type Arquivo, type Totais } from "./lib/tamanho";

const BRUTO = path.join(RAIZ, ".auditoria-local", "tamanho.json");
const GUIA = "docs/estrutura.md";
const IGNORADOS = new Set(["package-lock.json"]);
const GERADOS = ["docs/auditoria/medicoes/"];
const AREA_DA_AUDITORIA = AREAS.find((a) => a.nome === "auditoria")!;

/** O projeto sem a própria auditoria: base do total e dos maiores arquivos. */
const semAuditoria = (arvore: readonly Arquivo[]): Arquivo[] => arvore.filter((a) => !AREA_DA_AUDITORIA.prefixos.some((p) => a.caminho.startsWith(p)));

type Opcoes = { saida?: string; bruto: boolean };

function lerOpcoes(argv: string[]): Opcoes {
  const valor = (nome: string) => (argv.includes(nome) ? argv[argv.indexOf(nome) + 1] : undefined);
  return { saida: valor("--saida"), bruto: argv.includes("--bruto") };
}

function lerArvore(): Arquivo[] {
  const r = spawnSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { cwd: RAIZ, encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ls-files falhou: ${r.stderr.toString()}`);
  const arquivos: Arquivo[] = [];
  for (const caminho of r.stdout.toString("utf8").split("\0").filter(Boolean)) {
    if (IGNORADOS.has(path.basename(caminho)) || GERADOS.some((g) => caminho.startsWith(g))) continue;
    const absoluto = path.join(RAIZ, caminho);
    if (!existsSync(absoluto)) continue; // removido da pasta e ainda no índice
    const bytes = readFileSync(absoluto);
    if (bytes.includes(0)) continue; // binário (imagem, fonte): não é texto para ler
    arquivos.push({ caminho, conteudo: bytes.toString("utf8") });
  }
  return arquivos;
}

type Dependencias = { producao: number; desenvolvimento: number };

function lerDependencias(): Dependencias {
  const pacote = JSON.parse(readFileSync(path.join(RAIZ, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  return { producao: Object.keys(pacote.dependencies ?? {}).length, desenvolvimento: Object.keys(pacote.devDependencies ?? {}).length };
}

function medicoesDe(arvore: readonly Arquivo[], porArea: Record<string, Totais>, dependencias: Dependencias): Medicao[] {
  const base = (id: string, unidade: string): BaseDeMedicao => ({ id, area: "codigo", unidade, ambiente: "repositorio" });
  const exata = (id: string, unidade: string, valor: number) => medicaoExata(base(id, unidade), valor);
  const medicoes: Medicao[] = [];

  const totais = (prefixo: string, t: Totais) => [
    exata(`${prefixo}.arquivos`, "arquivos", t.arquivos),
    exata(`${prefixo}.linhas`, "linhas", t.linhas),
    exata(`${prefixo}.bytes`, "bytes", t.bytes),
  ];
  for (const [nome, t] of Object.entries(porArea)) medicoes.push(...totais(`codigo.${nome}`, t));
  const projeto = semAuditoria(arvore);
  medicoes.push(...totais("codigo.total", totaisDe(projeto)));
  medicoes.push(exata("codigo.dependencias.producao", "pacotes", dependencias.producao));
  medicoes.push(exata("codigo.dependencias.desenvolvimento", "pacotes", dependencias.desenvolvimento));
  medicoes.push(exata("codigo.maiorArquivo.linhas", "linhas", maioresArquivos(projeto, 1)[0]?.linhas ?? 0));

  // Peso de contexto: o "antes" é o modelo de leitura sem mapa; o "depois", só quando o guia já existe.
  const comGuia = arvore.some((a) => a.caminho === GUIA);
  for (const tarefa of TAREFAS_TIPICAS) {
    const { antes, depois } = compararLeitura(arvore, tarefa);
    const lados: [string, Totais][] = [["antes", antes], ...(comGuia ? ([["depois", depois]] as [string, Totais][]) : [])];
    for (const [lado, t] of lados) {
      for (const [campo, unidade] of [["arquivos", "arquivos"], ["linhas", "linhas"], ["bytes", "bytes"], ["tokensEstimados", "tokens"]] as const) {
        medicoes.push({ ...exata(`contexto.tarefa.${tarefa.nome}.${lado}.${campo}`, unidade, t[campo]), area: "contexto" });
      }
    }
  }
  if (comGuia) {
    const guia = arvore.find((a) => a.caminho === GUIA)!;
    medicoes.push({ ...exata("contexto.guia.linhas", "linhas", contarLinhas(guia.conteudo)), area: "contexto" });
  }
  return medicoes;
}

function mostrar(porArea: Record<string, Totais>, dependencias: Dependencias, arvore: readonly Arquivo[]): void {
  const linha = (nome: string, t: Totais) =>
    console.log(`${nome.padEnd(28)} ${String(t.arquivos).padStart(5)} ${String(t.linhas).padStart(8)} ${String(Math.round(t.bytes / 1024)).padStart(7)} ${String(t.tokensEstimados).padStart(9)}`);
  console.log("área                         arqs   linhas      KB   tokens~");
  for (const [nome, t] of Object.entries(porArea)) linha(nome, t);
  linha("TOTAL (sem a auditoria)", totaisDe(semAuditoria(arvore)));
  console.log(`\nDependências: ${dependencias.producao} de produção, ${dependencias.desenvolvimento} de desenvolvimento`);

  console.log("\nMaiores arquivos (linhas):");
  for (const a of maioresArquivos(semAuditoria(arvore), 15)) console.log(`  ${String(a.linhas).padStart(6)}  ${a.caminho}`);

  console.log("\nPeso de contexto das tarefas típicas (modelo SEM mapa; 'depois' só com o guia):");
  for (const tarefa of TAREFAS_TIPICAS) {
    const { antes, depois, reducaoPercentual } = compararLeitura(arvore, tarefa);
    const guia = arvore.some((a) => a.caminho === GUIA);
    console.log(`  ${tarefa.nome.padEnd(40)} antes ${String(antes.arquivos).padStart(4)} arqs ${String(antes.linhas).padStart(6)} linhas ${String(antes.tokensEstimados).padStart(7)} tokens~` +
      (guia ? `  | depois ${String(depois.arquivos).padStart(3)} arqs ${String(depois.linhas).padStart(5)} linhas ${String(depois.tokensEstimados).padStart(6)} tokens~ (${reducaoPercentual?.toFixed(0)}%)` : ""));
    if (antes.ausentes.length > 0) console.log(`      caminhos 'antes' que não existem: ${antes.ausentes.join(", ")}`);
    if (guia && depois.ausentes.length > 0) console.log(`      caminhos 'depois' que não existem: ${depois.ausentes.join(", ")}`);
  }
}

function principal(): void {
  const opcoes = lerOpcoes(process.argv.slice(2));
  const arvore = lerArvore();
  const porArea = somarPorArea(arvore, AREAS);
  const dependencias = lerDependencias();
  mostrar(porArea, dependencias, arvore);

  if (opcoes.bruto) {
    mkdirSync(path.dirname(BRUTO), { recursive: true });
    const arquivos = arvore.map((a) => ({ caminho: a.caminho, linhas: contarLinhas(a.conteudo), bytes: Buffer.byteLength(a.conteudo, "utf8") }));
    writeFileSync(BRUTO, `${JSON.stringify({ porArea, dependencias, arquivos }, null, 2)}\n`);
    console.error(`\nDetalhes gravados em ${path.relative(RAIZ, BRUTO)}.`);
  }
  if (opcoes.saida) {
    const arquivo = path.resolve(RAIZ, opcoes.saida);
    if (!existsSync(arquivo)) throw new Error(`${opcoes.saida} ainda não existe: rode primeiro o medir-telas.ts --saida (ele cria o arquivo com o perfil).`);
    const medicoes = medicoesDe(arvore, porArea, dependencias);
    gravarMedicoes(arquivo, medicoes);
    console.error(`${medicoes.length} medições de código e contexto gravadas em ${opcoes.saida}.`);
  }
}

try {
  principal();
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
}
