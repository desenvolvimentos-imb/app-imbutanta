// Lê o histórico de execuções do GitHub Actions (SÓ LEITURA, via `gh`) e calcula tempo por etapa, espera,
// intermitência, trabalho repetido e minutos (feature 009; contrato de medições, item 6).
//
// Uso:
//   npx tsx scripts/auditoria/historico-ci.ts                      # lê o GitHub e grava o bruto em .auditoria-local/
//   npx tsx scripts/auditoria/historico-ci.ts --saida <medicoes.json>   # idem, e junta as medições ao arquivo
//   npx tsx scripts/auditoria/historico-ci.ts --do-bruto --saida <medicoes.json>   # NÃO chama o GitHub: usa o bruto salvo
//   npx tsx scripts/auditoria/historico-ci.ts --do-bruto --serie                    # tabela cronológica em Markdown
//
// O histórico do GitHub é limitado no tempo; por isso a primeira execução guarda o bruto, e as medições
// podem ser refeitas depois a partir dele. O que se guarda é SÓ número, nome de etapa e identificador de
// execução: nenhuma mensagem de commit, nome de pessoa ou trecho de log (do log sai só um sim/não:
// "parece falha do ambiente?").
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  GRUPOS_DE_TESTE,
  classificarIntermitencia,
  duracaoPorEtapa,
  execucoesRepetidas,
  minutosPorMes,
  normalizarEtapa,
  pareceFalhaDeAmbiente,
  participacaoPorGrupo,
  resumirExecucoes,
  tempoTotal,
  type Etapa,
  type Execucao,
  type Job,
  type Tentativa,
} from "./lib/ci";
import { resumir, type Resumo } from "./lib/estatistica";
import { gravarMedicoes } from "./lib/gravar";
import { medicaoExata, type Medicao } from "./lib/medicao";

const RAIZ = path.resolve(__dirname, "..", "..");
const BRUTO_PADRAO = path.join(RAIZ, ".auditoria-local", "historico-ci.json");
const FLUXO_CI = { nome: "CI", job: "verificar" };
const FLUXO_MIGRACOES = { nome: "Migrações" };
const JANELA_DE_VERDES = 20;
// O conjunto de testes cresceu muito ao longo do histórico; a janela recente (a mesma regra de "verdes mais novas")
// mostra o CI de HOJE, e a de 20 mostra a tendência. A final repete as duas.
const JANELA_RECENTE = 5;
const AREA = "verificacoes";

// --- Acesso ao GitHub (só leitura) ------------------------------------------------------------------

function gh(argumentos: string[]): string {
  return execFileSync("gh", argumentos, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
}
const ghJson = <T>(argumentos: string[]): T => JSON.parse(gh(argumentos)) as T;

type RunDaLista = { databaseId: number; conclusion: string; status: string; event: string; createdAt: string; attempt: number; headSha: string };
type EtapaGh = { name: string; conclusion: string; startedAt: string; completedAt: string };
type JobGh = { name: string; conclusion: string; startedAt: string; completedAt: string; steps: EtapaGh[] };

// Etapa ou job pulado vem com horário zerado; não é tempo de trabalho.
const temHorario = (x: { conclusion: string; startedAt: string; completedAt: string }) =>
  x.conclusion !== "skipped" && Date.parse(x.startedAt) > Date.parse("2000-01-01") && Date.parse(x.completedAt) >= Date.parse(x.startedAt);

function paraJobs(jobs: JobGh[]): Job[] {
  return jobs.filter(temHorario).map((j) => ({
    nome: j.name,
    inicio: j.startedAt,
    fim: j.completedAt,
    conclusao: j.conclusion,
    etapas: j.steps.filter(temHorario).map<Etapa>((e) => ({ nome: e.name, inicio: e.startedAt, fim: e.completedAt, conclusao: e.conclusion })),
  }));
}

const etapaQueFalhou = (jobs: JobGh[], normalizar: (n: string) => string): string | undefined => {
  for (const job of jobs) for (const e of job.steps) if (e.conclusion === "failure") return normalizar(e.name);
  return undefined;
};

function parecemAmbiente(repo: string, id: number, tentativa: number): boolean | undefined {
  try {
    return pareceFalhaDeAmbiente(gh(["run", "view", String(id), "--log-failed", "--attempt", String(tentativa), "-R", repo]));
  } catch {
    return undefined; // log expirado ou indisponível: a causa fica só pela etapa
  }
}

const arvores = new Map<string, string>();
function conteudoDe(repo: string, sha: string): string {
  if (!arvores.has(sha)) arvores.set(sha, gh(["api", `repos/${repo}/commits/${sha}`, "--jq", ".commit.tree.sha"]).trim());
  return arvores.get(sha)!;
}

type Bruto = { lidoEm: string; repo: string; fluxos: Record<string, Execucao[]>; alertas: string[] };

function lerExecucao(repo: string, fluxo: string, run: RunDaLista, normalizar: (n: string) => string, alertas: string[]): Execucao | null {
  try {
    const detalhe = ghJson<{ jobs: JobGh[] }>(["run", "view", String(run.databaseId), "--json", "jobs", "-R", repo]);
    const tentativas: Tentativa[] = [];
    for (let n = 1; n <= run.attempt; n++) {
      const ultima = n === run.attempt;
      const jobs = ultima
        ? detalhe.jobs
        : ghJson<JobGh[]>(["api", `repos/${repo}/actions/runs/${run.databaseId}/attempts/${n}/jobs`, "--jq", "[.jobs[] | {name, conclusion, startedAt: .started_at, completedAt: .completed_at, steps: [.steps[] | {name, conclusion, startedAt: .started_at, completedAt: .completed_at}]}]"]);
      const conclusao = ultima
        ? run.conclusion
        : (ghJson<{ conclusion: string }>(["api", `repos/${repo}/actions/runs/${run.databaseId}/attempts/${n}`, "--jq", "{conclusion}"]).conclusion);
      const falhou = conclusao === "failure" || conclusao === "timed_out";
      tentativas.push({
        numero: n,
        conclusao,
        ...(falhou ? { etapaQueFalhou: etapaQueFalhou(jobs, normalizar), sinalDeAmbiente: parecemAmbiente(repo, run.databaseId, n) } : {}),
      });
    }
    return {
      id: run.databaseId,
      fluxo,
      evento: run.event,
      conteudo: conteudoDe(repo, run.headSha),
      criadaEm: run.createdAt,
      tentativas,
      jobs: paraJobs(detalhe.jobs),
    };
  } catch (erro) {
    alertas.push(`execução ${run.databaseId} (${fluxo}) ignorada: ${(erro as Error).message.split("\n")[0]}`);
    return null;
  }
}

function lerDoGitHub(limite: number): Bruto {
  const repo = gh(["repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner"]).trim();
  const alertas: string[] = [];
  const fluxos: Record<string, Execucao[]> = {};
  for (const { nome } of [FLUXO_CI, FLUXO_MIGRACOES]) {
    // Só campos que não carregam texto de pessoa: nada de título ou mensagem do commit.
    const lista = ghJson<RunDaLista[]>(["run", "list", "--workflow", nome, "--limit", String(limite), "--json", "databaseId,conclusion,status,event,createdAt,attempt,headSha", "-R", repo]);
    const normalizar = nome === FLUXO_CI.nome ? normalizarEtapa : (n: string) => n;
    fluxos[nome] = [];
    for (const [i, run] of lista.filter((r) => r.status === "completed").entries()) {
      process.stderr.write(`\r${nome}: ${i + 1}/${lista.length}   `);
      const execucao = lerExecucao(repo, nome, run, normalizar, alertas);
      if (execucao) fluxos[nome].push(execucao);
    }
    process.stderr.write("\n");
  }
  return { lidoEm: new Date().toISOString(), repo, fluxos, alertas };
}

// --- Medições ---------------------------------------------------------------------------------------

const verdes = (execucoes: Execucao[], quantas = JANELA_DE_VERDES) =>
  execucoes
    .filter((e) => e.tentativas.at(-1)?.conclusao === "success" && e.jobs.length > 0)
    .sort((a, b) => Date.parse(b.criadaEm) - Date.parse(a.criadaEm))
    .slice(0, quantas);

/** Resumo de tempo; com menos de 5 execuções verdes registra a quantidade real e avisa na nota. */
function deResumo(id: string, unidade: string, resumo: Resumo, nota?: string): Medicao {
  const curto = resumo.repeticoes < 5 ? `só ${resumo.repeticoes} execução(ões) na janela` : undefined;
  return { id, area: AREA, unidade, ambiente: "github", valor: resumo.valor, faixa: resumo.faixa, repeticoes: resumo.repeticoes, exata: false, ...(curto || nota ? { nota: [nota, curto].filter(Boolean).join("; ") } : {}) };
}

/** Total, espera, etapas e participação dos grupos de testes de uma janela de execuções verdes. */
function medicoesDaJanela(janela: Execucao[], prefixo: string, descricao: string): Medicao[] {
  if (janela.length === 0) return [];
  const medicoes: Medicao[] = [];
  const resumo = resumirExecucoes(janela, FLUXO_CI.job);
  medicoes.push(deResumo(`${prefixo}.total`, "s", resumo.total, descricao));
  if (resumo.espera) medicoes.push(deResumo(`${prefixo}.espera`, "s", resumo.espera, "criação → início do primeiro job, sem reexecuções"));
  for (const [nome, r] of Object.entries(resumo.etapas)) medicoes.push(deResumo(`${prefixo}.etapa.${nome}`, "s", r));

  // Participação de cada grupo de testes: por execução, para a faixa mostrar a variação real.
  const porGrupo = Object.fromEntries(GRUPOS_DE_TESTE.map((g) => [g, [] as number[]]));
  for (const e of janela) {
    const job = e.jobs.find((j) => j.nome === FLUXO_CI.job);
    const total = tempoTotal(e, FLUXO_CI.job);
    if (!job || !total) continue;
    const parte = participacaoPorGrupo(duracaoPorEtapa(job), total);
    for (const g of GRUPOS_DE_TESTE) porGrupo[g].push(parte[g]);
  }
  for (const g of GRUPOS_DE_TESTE) {
    if (porGrupo[g].length > 0) medicoes.push(deResumo(`${prefixo}.grupo.${g}.participacao`, "%", resumir(porGrupo[g])));
  }
  return medicoes;
}

function medicoesDoCi(execucoes: Execucao[]): Medicao[] {
  const base = { area: AREA, ambiente: "github" };
  const janela = verdes(execucoes);
  const medicoes: Medicao[] = [
    ...medicoesDaJanela(janela, "ci", `mediana das últimas ${janela.length} execuções verdes do fluxo CI (o conjunto de testes cresceu ao longo delas: é tendência)`),
    ...medicoesDaJanela(verdes(execucoes, JANELA_RECENTE), "ci.recente", `mediana das ${JANELA_RECENTE} execuções verdes mais novas do fluxo CI (o CI de hoje)`),
  ];

  const inter = classificarIntermitencia(execucoes);
  const doTeste = inter.intermitentes.filter((i) => i.causa === "do-teste").length;
  medicoes.push(
    medicaoExata({ ...base, id: "ci.intermitencia.taxa", unidade: "%", nota: `${inter.intermitentes.length} de ${inter.conteudosVerificados} conteúdos verificados falharam e passaram sem mudar o código` }, inter.taxa),
    medicaoExata({ ...base, id: "ci.intermitencia.doTeste", unidade: "conteúdos" }, doTeste),
    medicaoExata({ ...base, id: "ci.intermitencia.doAmbiente", unidade: "conteúdos" }, inter.intermitentes.length - doTeste),
    medicaoExata({ ...base, id: "ci.falhasReais", unidade: "conteúdos", nota: "falharam e nunca passaram com o mesmo conteúdo (fora da taxa)" }, inter.reais),
    medicaoExata({ ...base, id: "ci.repetidas", unidade: "execuções", nota: "mesmo conteúdo verificado em mais de uma execução do mesmo fluxo" }, execucoesRepetidas(execucoes).extras),
    medicaoExata({ ...base, id: "ci.execucoes.janela", unidade: "execuções", nota: "execuções do fluxo CI lidas do histórico" }, execucoes.length),
  );
  return medicoes;
}

function medicoesDeMigracoes(execucoes: Execucao[]): Medicao[] {
  const janela = verdes(execucoes);
  const medicoes: Medicao[] = [];
  const jobs = new Set(janela.flatMap((e) => e.jobs.map((j) => j.nome)));
  for (const job of jobs) {
    const resumo = resumirExecucoes(janela, job, (n) => n);
    medicoes.push(deResumo(`migracoes.${job}.total`, "s", resumo.total));
    if (resumo.espera) medicoes.push(deResumo(`migracoes.${job}.espera`, "s", resumo.espera, "inclui a espera da aprovação manual quando o ambiente exige"));
  }
  return medicoes;
}

function medicoesDeMinutos(todas: Execucao[]): Medicao[] {
  return Object.entries(minutosPorMes(todas)).map(([mes, minutos]) =>
    medicaoExata({ id: `ci.minutos.${mes}`, area: AREA, unidade: "min", ambiente: "github", nota: "por job arredondado ao minuto, só jobs da última tentativa de cada execução (CI e Migrações)" }, minutos),
  );
}

export function medicoesDoHistorico(bruto: Bruto): Medicao[] {
  const ci = bruto.fluxos[FLUXO_CI.nome] ?? [];
  const migracoes = bruto.fluxos[FLUXO_MIGRACOES.nome] ?? [];
  return [...medicoesDoCi(ci), ...medicoesDeMigracoes(migracoes), ...medicoesDeMinutos([...ci, ...migracoes])];
}

/** Série cronológica do CI (uma linha por execução) para o relatório; todo número sai do bruto salvo. */
function serieEmMarkdown(execucoes: Execucao[]): string {
  const linhas = [...execucoes]
    .filter((e) => e.jobs.some((j) => j.nome === FLUXO_CI.job))
    .sort((a, b) => Date.parse(a.criadaEm) - Date.parse(b.criadaEm))
    .map((e) => {
      const job = e.jobs.find((j) => j.nome === FLUXO_CI.job)!;
      const etapas = duracaoPorEtapa(job);
      const final = e.tentativas.at(-1)!;
      const s = (n: number | undefined) => (n === undefined ? "—" : String(Math.round(n)));
      return `| ${e.criadaEm.slice(0, 10)} | ${e.evento} | ${e.tentativas.length} | ${final.conclusao} | ${s(tempoTotal(e, FLUXO_CI.job) ?? undefined)} | ${s(etapas["supabase-start"])} | ${s(etapas.navegador)} | ${s(etapas.e2e)} |`;
    });
  return ["| Data | Evento | Tentativas | Resultado | Total (s) | Supabase (s) | Navegador (s) | Ponta a ponta (s) |", "|---|---|---|---|---|---|---|---|", ...linhas].join("\n");
}

// --- Linha de comando -------------------------------------------------------------------------------

function opcao(argumentos: string[], nome: string): string | undefined {
  const i = argumentos.indexOf(nome);
  return i >= 0 ? argumentos[i + 1] : undefined;
}

function principal(argumentos: string[]): void {
  const caminhoBruto = path.resolve(RAIZ, opcao(argumentos, "--bruto") ?? BRUTO_PADRAO);
  const saida = opcao(argumentos, "--saida");
  const limite = Number(opcao(argumentos, "--limite") ?? 100);

  let bruto: Bruto;
  if (argumentos.includes("--do-bruto")) {
    if (!existsSync(caminhoBruto)) throw new Error(`Não há bruto salvo em ${caminhoBruto}. Rode sem --do-bruto uma vez.`);
    bruto = JSON.parse(readFileSync(caminhoBruto, "utf8")) as Bruto;
  } else {
    bruto = lerDoGitHub(limite);
    mkdirSync(path.dirname(caminhoBruto), { recursive: true });
    writeFileSync(caminhoBruto, `${JSON.stringify(bruto, null, 2)}\n`);
    console.error(`Histórico bruto salvo em ${path.relative(RAIZ, caminhoBruto)} (ignorado pelo git).`);
  }
  for (const alerta of bruto.alertas) console.error(`AVISO: ${alerta}`);

  if (argumentos.includes("--serie")) {
    console.log(serieEmMarkdown(bruto.fluxos[FLUXO_CI.nome] ?? []));
    return;
  }

  const medicoes = medicoesDoHistorico(bruto);
  if (saida) {
    gravarMedicoes(path.resolve(RAIZ, saida), medicoes);
    console.error(`${medicoes.length} medições do CI gravadas em ${saida}.`);
  }
  for (const m of medicoes) {
    const faixa = m.faixa ? ` [${m.faixa.min}–${m.faixa.max}]` : "";
    console.log(`${m.id.padEnd(40)} ${String(m.valor).padStart(8)} ${m.unidade}${faixa}  (n=${m.repeticoes})`);
  }
}

principal(process.argv.slice(2));
