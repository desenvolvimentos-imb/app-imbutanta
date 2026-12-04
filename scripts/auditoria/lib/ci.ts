// O que se tira do histórico de execuções do GitHub (feature 009): tempo por etapa, espera,
// intermitência × falha real, trabalho repetido e minutos. A leitura em si (`gh`, só leitura) fica no
// `historico-ci.ts`; aqui só a lógica pura, sem rede. Os dados guardados são APENAS números, nomes de
// etapa e identificadores de execução: nada de mensagem de commit nem de pessoa.
import { resumir, type Resumo } from "./estatistica";

export type Etapa = { nome: string; inicio: string; fim: string; conclusao: string };
export type Job = { nome: string; inicio: string; fim: string; conclusao: string; etapas: Etapa[] };

export type Tentativa = {
  numero: number;
  conclusao: string;
  /** Identificador JÁ normalizado (ver {@link normalizarEtapa}) da etapa que falhou, se falhou. */
  etapaQueFalhou?: string;
  /** O trecho do erro parece falha do ambiente (limite de requisições, rede)? Ver {@link pareceFalhaDeAmbiente}. */
  sinalDeAmbiente?: boolean;
};

export type Execucao = {
  id: number;
  fluxo: string;
  evento: string;
  /** Identifica o CONTEÚDO verificado (hash da árvore do commit), não o commit: o mesmo conteúdo em PR e em push tem o mesmo valor. */
  conteudo: string;
  criadaEm: string;
  tentativas: Tentativa[];
  /** Jobs da última tentativa (é o que o `gh run view` devolve). */
  jobs: Job[];
};

const segundosEntre = (inicio: string, fim: string) => (Date.parse(fim) - Date.parse(inicio)) / 1000;

// --- Etapas -----------------------------------------------------------------------------------------

export const GRUPOS_DE_TESTE = ["unitarios", "pgtap", "integracao", "e2e"] as const;
export type GrupoDeTeste = (typeof GRUPOS_DE_TESTE)[number];

const NOMES_DE_ETAPA: readonly (readonly [RegExp, string])[] = [
  [/^run npm ci$/i, "npm-ci"],
  [/^run npm run lint$/i, "lint"],
  [/^run npm run typecheck$/i, "tipos"],
  [/^run npm test$/i, "unitarios"],
  [/^subir supabase local$/i, "supabase-start"],
  [/pgtap/i, "pgtap"],
  [/^testes de integra[çc][ãa]o/i, "integracao"],
  [/playwright install/i, "navegador"],
  [/^testes ponta a ponta$/i, "e2e"],
];

/** Do nome que o GitHub mostra para o identificador do contrato. O que não se reconhece vira "outras". */
export function normalizarEtapa(nome: string): string {
  return NOMES_DE_ETAPA.find(([padrao]) => padrao.test(nome.trim()))?.[1] ?? "outras";
}

/**
 * Segundos por etapa (nome normalizado) em um job; etapas não reconhecidas somam em "outras". Outro
 * fluxo (por exemplo, o de migrações) pode passar o próprio `normalizar` e manter os nomes como estão.
 */
export function duracaoPorEtapa(job: Job, normalizar: (nome: string) => string = normalizarEtapa): Record<string, number> {
  const porEtapa: Record<string, number> = {};
  for (const etapa of job.etapas) {
    const nome = normalizar(etapa.nome);
    porEtapa[nome] = (porEtapa[nome] ?? 0) + segundosEntre(etapa.inicio, etapa.fim);
  }
  return porEtapa;
}

/** % do tempo total que cada grupo de testes ocupa (uma casa decimal). */
export function participacaoPorGrupo(etapas: Record<string, number>, total: number): Record<GrupoDeTeste, number> {
  const participacao = {} as Record<GrupoDeTeste, number>;
  for (const grupo of GRUPOS_DE_TESTE) {
    participacao[grupo] = total > 0 ? Math.round(((etapas[grupo] ?? 0) / total) * 1000) / 10 : 0;
  }
  return participacao;
}

// --- Minutos, espera e tempo total ------------------------------------------------------------------

/** O GitHub arredonda CADA job para cima, ao minuto: um job de 61 s consome 2 min. */
export function minutosDoJob(job: Job): number {
  const segundos = segundosEntre(job.inicio, job.fim);
  return Number.isFinite(segundos) && segundos > 0 ? Math.ceil(segundos / 60) : 0;
}

/** Minutos por mês (AAAA-MM, pelo início do job). Conta só os jobs da última tentativa de cada execução. */
export function minutosPorMes(execucoes: readonly Execucao[]): Record<string, number> {
  const porMes: Record<string, number> = {};
  for (const execucao of execucoes) {
    for (const job of execucao.jobs) {
      const mes = job.inicio.slice(0, 7);
      porMes[mes] = (porMes[mes] ?? 0) + minutosDoJob(job);
    }
  }
  return porMes;
}

/** Espera = da criação da execução até o início do primeiro job (fila do GitHub, não é trabalho do código). */
export function esperaDaExecucao(execucao: Execucao): number | null {
  if (execucao.jobs.length === 0) return null;
  const primeiroInicio = Math.min(...execucao.jobs.map((j) => Date.parse(j.inicio)));
  return (primeiroInicio - Date.parse(execucao.criadaEm)) / 1000;
}

/** Tempo de execução do job pedido, sem a espera. Job ausente → null (nada de zero inventado). */
export function tempoTotal(execucao: Execucao, nomeDoJob: string): number | null {
  const job = execucao.jobs.find((j) => j.nome === nomeDoJob);
  return job ? segundosEntre(job.inicio, job.fim) : null;
}

// --- Intermitência ----------------------------------------------------------------------------------

const SINAIS_DE_AMBIENTE =
  /rate exceeded|rate limit|toomanyrequests|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ENOTFOUND|socket hang up|TLS handshake timeout|503 Service Unavailable/i;

/** O trecho do erro aponta para o ambiente (limite de requisições, rede) e não para o código ou o teste? */
export function pareceFalhaDeAmbiente(trecho: string): boolean {
  return SINAIS_DE_AMBIENTE.test(trecho);
}

export type CausaDeFalha = "do-teste" | "do-ambiente";

/** Falha em etapa de teste é "do teste"; em qualquer outra (instalar, subir o Supabase…) é "do ambiente". */
export function causaDaEtapa(etapa: string): CausaDeFalha {
  return (GRUPOS_DE_TESTE as readonly string[]).includes(etapa) ? "do-teste" : "do-ambiente";
}

export type Intermitencia = { conteudo: string; etapa: string; causa: CausaDeFalha };
export type ResultadoDeIntermitencia = {
  conteudosVerificados: number;
  intermitentes: Intermitencia[];
  /** Conteúdos que falharam e NUNCA passaram (o código estava errado, ou a falha ainda não foi resolvida). Fora da taxa. */
  reais: number;
  /** intermitentes ÷ conteúdos verificados, em % (uma casa). */
  taxa: number;
};

const FALHAS = new Set(["failure", "timed_out"]);

/**
 * Intermitente = o MESMO conteúdo deu resultados diferentes (falhou e passou), na mesma execução
 * reexecutada ou em execuções diferentes. Falha real = o conteúdo falhou e nunca passou: só passou
 * depois que o código mudou, então o erro era do código. Cancelada e pulada não contam.
 */
export function classificarIntermitencia(execucoes: readonly Execucao[]): ResultadoDeIntermitencia {
  const porConteudo = new Map<string, Execucao[]>();
  for (const e of [...execucoes].sort((a, b) => Date.parse(a.criadaEm) - Date.parse(b.criadaEm))) {
    const chave = `${e.fluxo}|${e.conteudo}`;
    porConteudo.set(chave, [...(porConteudo.get(chave) ?? []), e]);
  }

  let verificados = 0;
  let reais = 0;
  const intermitentes: Intermitencia[] = [];

  for (const grupo of porConteudo.values()) {
    const tentativas = grupo.flatMap((e) => [...e.tentativas].sort((a, b) => a.numero - b.numero));
    const validas = tentativas.filter((t) => t.conclusao === "success" || FALHAS.has(t.conclusao));
    if (validas.length === 0) continue;
    verificados++;

    const primeiraFalha = validas.find((t) => FALHAS.has(t.conclusao));
    const passou = validas.some((t) => t.conclusao === "success");
    if (!primeiraFalha) continue;
    if (!passou) {
      reais++;
      continue;
    }
    const etapa = primeiraFalha.etapaQueFalhou ?? "desconhecida";
    intermitentes.push({
      conteudo: grupo[0].conteudo,
      etapa,
      causa: primeiraFalha.sinalDeAmbiente ? "do-ambiente" : causaDaEtapa(etapa),
    });
  }

  const taxa = verificados === 0 ? 0 : Math.round((intermitentes.length / verificados) * 1000) / 10;
  return { conteudosVerificados: verificados, intermitentes, reais, taxa };
}

// --- Trabalho repetido ------------------------------------------------------------------------------

export type GrupoRepetido = { fluxo: string; conteudo: string; execucoes: number[] };

/**
 * O mesmo conteúdo verificado em mais de uma execução do mesmo fluxo (por exemplo, no PR e de novo no
 * push de depois do merge). Reexecutar a MESMA execução (tentativa 2) não entra aqui: é intermitência.
 */
export function execucoesRepetidas(execucoes: readonly Execucao[]): { grupos: GrupoRepetido[]; extras: number } {
  const verificou = (e: Execucao) => e.tentativas.some((t) => t.conclusao === "success" || FALHAS.has(t.conclusao));
  const porConteudo = new Map<string, Execucao[]>();
  for (const e of [...execucoes].filter(verificou).sort((a, b) => Date.parse(a.criadaEm) - Date.parse(b.criadaEm))) {
    const chave = `${e.fluxo}|${e.conteudo}`;
    porConteudo.set(chave, [...(porConteudo.get(chave) ?? []), e]);
  }
  const grupos: GrupoRepetido[] = [];
  let extras = 0;
  for (const lista of porConteudo.values()) {
    if (lista.length < 2) continue;
    grupos.push({ fluxo: lista[0].fluxo, conteudo: lista[0].conteudo, execucoes: lista.map((e) => e.id) });
    extras += lista.length - 1;
  }
  return { grupos, extras };
}

// --- Resumo -----------------------------------------------------------------------------------------

export type ResumoDeExecucoes = {
  etapas: Record<string, Resumo>;
  total: Resumo;
  /** null quando nenhuma execução da janela tem espera confiável (todas foram reexecutadas). */
  espera: Resumo | null;
};

/**
 * Mediana e faixa por etapa, do tempo total do job e da espera, sobre as execuções que têm o job. A
 * espera ignora as execuções reexecutadas: na tentativa 2 o job começa quando alguém clica em
 * "reexecutar", horas depois, e isso mediria a rotina da pessoa, não a fila do GitHub.
 */
export function resumirExecucoes(
  execucoes: readonly Execucao[],
  nomeDoJob: string,
  normalizar: (nome: string) => string = normalizarEtapa,
): ResumoDeExecucoes {
  const porEtapa = new Map<string, number[]>();
  const totais: number[] = [];
  const esperas: number[] = [];

  for (const e of execucoes) {
    const job = e.jobs.find((j) => j.nome === nomeDoJob);
    if (!job) continue;
    totais.push(segundosEntre(job.inicio, job.fim));
    const espera = esperaDaExecucao(e);
    if (espera !== null && e.tentativas.length === 1) esperas.push(espera);
    for (const [nome, segundos] of Object.entries(duracaoPorEtapa(job, normalizar))) {
      porEtapa.set(nome, [...(porEtapa.get(nome) ?? []), segundos]);
    }
  }
  if (totais.length === 0) throw new Error(`Nenhuma execução tem o job "${nomeDoJob}"`);

  return {
    etapas: Object.fromEntries([...porEtapa].map(([nome, valores]) => [nome, resumir(valores)])),
    total: resumir(totais),
    espera: esperas.length > 0 ? resumir(esperas) : null,
  };
}
