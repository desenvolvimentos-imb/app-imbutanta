// Decide o que a CI roda e escreve as saídas do job `escopo` (feature 018).
//
// Na CI (variáveis do GitHub): lê o evento, os rótulos e o diff do PR; escreve em `GITHUB_OUTPUT` as saídas
// `completa`, `motivo`, `areas`, `matriz` e `reaproveitar`, e o resumo legível em `GITHUB_STEP_SUMMARY`.
// Na máquina de quem desenvolve (simulação, sem GitHub):
//   node scripts/ci/decidir-escopo.mjs --simular --arquivos "src/lib/estudos/editor.ts,docs/x.md"
//   node scripts/ci/decidir-escopo.mjs --simular --base origin/develop --head HEAD
//   node scripts/ci/decidir-escopo.mjs --simular --completa --so-fragmento 1     # só os arquivos do fragmento 1
// QUALQUER erro termina em suíte completa: a decisão nunca "pula" testes por falha do próprio script.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { lerDuracoes, lerMapa, listarE2e } from "./lib/arquivos.mjs";
import { decidirEscopo, particionar, podeReaproveitar, resumoMarkdown } from "./lib/escopo.mjs";

const argumentos = process.argv.slice(2);
const opcao = (nome) => {
  const i = argumentos.indexOf(`--${nome}`);
  return i >= 0 ? argumentos[i + 1] : undefined;
};
const tem = (nome) => argumentos.includes(`--${nome}`);
const simular = tem("simular");

const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

/** `git diff --name-status` -> lista de caminhos; renomeado/copiado conta como os DOIS caminhos. */
export function caminhosDoDiff(saida) {
  const caminhos = new Set();
  for (const linha of saida.split("\n").filter(Boolean)) {
    const [, ...resto] = linha.split("\t");
    for (const caminho of resto) caminhos.add(caminho);
  }
  return [...caminhos];
}

function arquivosAlterados() {
  if (opcao("arquivos") !== undefined) return opcao("arquivos").split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  const base = opcao("base") ?? process.env.BASE_SHA;
  const head = opcao("head") ?? process.env.HEAD_SHA ?? "HEAD";
  if (!base) return null;
  return caminhosDoDiff(git("diff", "--name-status", "--find-renames", `${base}...${head}`));
}

function aprovadoNoPrParaMain(sha, repositorio) {
  const gh = (...args) => JSON.parse(execFileSync("gh", ["api", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
  const arvoreAtual = git("rev-parse", `${sha}^{tree}`).trim();
  const prs = gh(`repos/${repositorio}/commits/${sha}/pulls`).map((pr) => {
    let arvoreHead = null;
    let verde = false;
    try {
      arvoreHead = git("rev-parse", `${pr.head.sha}^{tree}`).trim();
      const execucoes = gh(`repos/${repositorio}/actions/runs?head_sha=${pr.head.sha}&event=pull_request&per_page=30`).workflow_runs;
      verde = execucoes.some(
        (e) => e.name === "CI" && e.conclusion === "success" && (e.pull_requests ?? []).some((p) => p.base?.ref === "main"),
      );
    } catch {
      /* sem a árvore ou sem a execução: não reaproveita */
    }
    return { base: pr.base.ref, arvoreHead, verde };
  });
  return podeReaproveitar({ arvoreAtual, prs });
}

function saida(nome, valor) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${nome}=${valor}\n`);
}

function principal() {
  const mapa = lerMapa();
  const duracoes = lerDuracoes();
  const todosE2e = listarE2e();
  const evento = opcao("evento") ?? process.env.GITHUB_EVENT_NAME ?? "pull_request";
  const destino = opcao("destino") ?? (evento === "push" ? process.env.GITHUB_REF_NAME : process.env.GITHUB_BASE_REF) ?? "develop";
  const rotulos = (opcao("rotulos") ?? process.env.ROTULOS ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  let decisao;
  try {
    decisao = decidirEscopo({
      evento, destino, rotulos, mapa, todosE2e,
      arquivos: evento === "pull_request" && !tem("completa") ? arquivosAlterados() : [],
      forcarCompleta: tem("completa"),
    });
  } catch (erro) {
    decisao = decidirEscopo({ evento: "push", destino: `erro: ${erro.message}`, mapa, todosE2e });
    decisao.motivo = `não foi possível decidir: ${erro.message}`;
  }

  let reaproveitar = false;
  if (!simular && evento === "push" && destino === "main" && process.env.GITHUB_SHA && process.env.GITHUB_REPOSITORY) {
    try {
      reaproveitar = aprovadoNoPrParaMain(process.env.GITHUB_SHA, process.env.GITHUB_REPOSITORY);
    } catch {
      reaproveitar = false; // dúvida -> roda tudo
    }
  }

  const fragmentos = particionar(decisao.e2e, duracoes);
  if (opcao("so-fragmento")) {
    const f = fragmentos.find((x) => x.fragmento === Number(opcao("so-fragmento")));
    console.log((f?.arquivos ?? []).join(" "));
    return;
  }
  const resumo = resumoMarkdown({ decisao, mapa, fragmentos, reaproveitar });
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumo + "\n");
  else console.log(resumo);

  const matriz = { include: fragmentos.map((f) => ({ fragmento: f.fragmento, total: f.total, estimativa: f.estimativa, arquivos: f.arquivos.join(" ") })) };
  saida("completa", String(decisao.completa));
  saida("motivo", decisao.motivo.replace(/\n/g, " "));
  saida("areas", JSON.stringify(decisao.areas));
  saida("matriz", JSON.stringify(matriz));
  saida("reaproveitar", String(reaproveitar));
  console.log(`::notice title=Escopo dos testes::${decisao.completa ? "suíte completa" : "parcial"}: ${decisao.motivo}`);
}

try {
  principal();
} catch (erro) {
  // Última rede: sem mapa ou sem Git, roda TUDO com 4 fragmentos "vazios" não existem; devolve completa e deixa o job pesar.
  console.error(`::warning title=Escopo::falha ao decidir (${erro.message}); rodando a suíte completa`);
  saida("completa", "true");
  saida("motivo", `não foi possível decidir: ${erro.message}`);
  saida("areas", "[]");
  saida("matriz", JSON.stringify({ include: [1, 2, 3, 4].map((n) => ({ fragmento: n, total: 4, estimativa: 0, arquivos: "tests/e2e" })) }));
  saida("reaproveitar", "false");
}
