// Tempo total e tempo de cada etapa de uma execução da CI, no resumo da execução (feature 018, RF-025).
// Uso na CI: GH_TOKEN, GITHUB_REPOSITORY e GITHUB_RUN_ID vêm do ambiente. Local: `node scripts/ci/resumo-tempos.mjs <run-id>`.
// Só leitura (API do GitHub). Falha em silêncio: o relatório nunca derruba a CI.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

const repositorio = process.env.GITHUB_REPOSITORY ?? execFileSync("gh", ["repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner"], { encoding: "utf8" }).trim();
const execucao = process.argv[2] ?? process.env.GITHUB_RUN_ID;
const gh = (caminho) => JSON.parse(execFileSync("gh", ["api", caminho], { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 }));
const segundos = (inicio, fim) => (inicio && fim ? Math.max(0, Math.round((new Date(fim) - new Date(inicio)) / 1000)) : null);
const formatar = (s) => (s === null ? "—" : s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s` : `${s} s`);

try {
  const info = gh(`repos/${repositorio}/actions/runs/${execucao}`);
  const { jobs } = gh(`repos/${repositorio}/actions/runs/${execucao}/jobs?per_page=100`);
  const linhas = ["## Tempo desta execução", ""];
  const fim = jobs.reduce((maior, j) => (j.completed_at && j.completed_at > maior ? j.completed_at : maior), info.run_started_at);
  linhas.push(`Total (início do primeiro job até o fim do último): **${formatar(segundos(info.run_started_at, fim))}**`, "");
  linhas.push("| Job | Duração | Etapas mais longas |", "|---|---:|---|");
  for (const job of jobs) {
    const etapas = (job.steps ?? [])
      .map((e) => ({ nome: e.name, s: segundos(e.started_at, e.completed_at) ?? 0 }))
      .filter((e) => e.s >= 5)
      .sort((a, b) => b.s - a.s)
      .slice(0, 4)
      .map((e) => `${e.nome} (${formatar(e.s)})`)
      .join("; ");
    linhas.push(`| ${job.name} | ${formatar(segundos(job.started_at, job.completed_at))} | ${etapas} |`);
  }
  const texto = linhas.join("\n") + "\n";
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, texto);
  else console.log(texto);
} catch (erro) {
  console.log(`::warning::não foi possível medir o tempo da execução: ${erro.message}`);
}
