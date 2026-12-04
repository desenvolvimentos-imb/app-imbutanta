// Auditoria (009): o que se tira do histórico de execuções do GitHub. A leitura em si (`gh`) é validada
// pelo quickstart; aqui só a lógica pura: nome normalizado de etapa, espera × execução, minutos
// arredondados por job, intermitência × falha real e trabalho repetido. Todas as execuções abaixo
// são FICTÍCIAS e só têm números, nomes de etapa e identificadores (nada de commit ou pessoa).
import { describe, expect, it } from "vitest";
import {
  classificarIntermitencia,
  duracaoPorEtapa,
  esperaDaExecucao,
  execucoesRepetidas,
  minutosDoJob,
  minutosPorMes,
  normalizarEtapa,
  pareceFalhaDeAmbiente,
  participacaoPorGrupo,
  resumirExecucoes,
  tempoTotal,
  type Execucao,
  type Job,
} from "../../../scripts/auditoria/lib/ci";

const ORIGEM = Date.UTC(2026, 10, 10, 10, 0, 0); // 10/11/2026 10:00:00 UTC
const hora = (segundos: number) => new Date(ORIGEM + segundos * 1000).toISOString();

const etapa = (nome: string, inicio: number, fim: number) => ({ nome, inicio: hora(inicio), fim: hora(fim), conclusao: "success" });
const job = (nome: string, inicio: number, fim: number, etapas: Job["etapas"] = []): Job => ({
  nome,
  inicio: hora(inicio),
  fim: hora(fim),
  conclusao: "success",
  etapas,
});

let contador = 0;
const execucao = (parcial: Partial<Execucao> & Pick<Execucao, "conteudo" | "tentativas">): Execucao => ({
  id: ++contador,
  fluxo: "CI",
  evento: "pull_request",
  criadaEm: hora(contador * 1000),
  jobs: [],
  ...parcial,
});

describe("normalizarEtapa: do nome que o GitHub mostra para o identificador do contrato", () => {
  it.each([
    ["Run npm ci", "npm-ci"],
    ["Run npm run lint", "lint"],
    ["Run npm run typecheck", "tipos"],
    ["Run npm test", "unitarios"],
    ["Subir Supabase local", "supabase-start"],
    ["Testes de banco (pgTAP)", "pgtap"],
    ["Testes de integração (concorrência e regras padrão = banco)", "integracao"],
    ["Run npx playwright install --with-deps chromium", "navegador"],
    ["Testes ponta a ponta", "e2e"],
    ["Set up job", "outras"],
    ["Run actions/checkout@v4", "outras"],
  ])("%s → %s", (nome, esperado) => {
    expect(normalizarEtapa(nome)).toBe(esperado);
  });
});

describe("duracaoPorEtapa", () => {
  it("soma os segundos de cada etapa pelo nome normalizado (as não reconhecidas viram 'outras')", () => {
    const j = job("verificar", 0, 100, [
      etapa("Set up job", 0, 2),
      etapa("Run actions/checkout@v4", 2, 5),
      etapa("Run npm ci", 5, 16),
      etapa("Run npm run lint", 16, 36),
      etapa("Testes ponta a ponta", 36, 96),
    ]);
    expect(duracaoPorEtapa(j)).toEqual({ outras: 5, "npm-ci": 11, lint: 20, e2e: 60 });
  });
});

describe("participacaoPorGrupo", () => {
  it("dá a porcentagem do tempo total que cada grupo de testes ocupa", () => {
    const etapas = { unitarios: 10, pgtap: 10, integracao: 20, e2e: 60, lint: 40 };
    expect(participacaoPorGrupo(etapas, 200)).toEqual({ unitarios: 5, pgtap: 5, integracao: 10, e2e: 30 });
  });

  it("grupo que não rodou conta zero", () => {
    expect(participacaoPorGrupo({ e2e: 50 }, 100)).toEqual({ unitarios: 0, pgtap: 0, integracao: 0, e2e: 50 });
  });
});

describe("minutos arredondados por job (como o GitHub contabiliza)", () => {
  it.each([
    [0, 0],
    [1, 1],
    [59, 1],
    [60, 1],
    [61, 2],
    [119, 2],
    [120, 2],
    [121, 3],
  ])("um job de %i s consome %i min", (segundos, minutos) => {
    expect(minutosDoJob(job("j", 0, segundos))).toBe(minutos);
  });

  it("arredonda CADA job antes de somar: dois jobs de 61 s são 4 min, não 3", () => {
    const e = execucao({ conteudo: "a", tentativas: [{ numero: 1, conclusao: "success" }], jobs: [job("a", 0, 61), job("b", 0, 61)] });
    expect(minutosPorMes([e])).toEqual({ "2026-11": 4 });
  });

  it("agrupa pelo mês em que o job começou", () => {
    const outubro = job("j", -(10 * 24 * 3600), -(10 * 24 * 3600) + 120); // 31/10, 10:00
    const novembro = job("j", 0, 300);
    const a = execucao({ conteudo: "a", tentativas: [{ numero: 1, conclusao: "success" }], jobs: [outubro] });
    const b = execucao({ conteudo: "b", tentativas: [{ numero: 1, conclusao: "success" }], jobs: [novembro] });
    expect(minutosPorMes([a, b])).toEqual({ "2026-10": 2, "2026-11": 5 });
  });
});

describe("espera × execução", () => {
  const e = execucao({
    conteudo: "a",
    tentativas: [{ numero: 1, conclusao: "success" }],
    criadaEm: hora(0),
    jobs: [job("verificar", 25, 325)],
  });

  it("a espera vai da criação da execução até o início do primeiro job", () => {
    expect(esperaDaExecucao(e)).toBe(25);
  });

  it("o tempo total é o do job pedido, sem a espera", () => {
    expect(tempoTotal(e, "verificar")).toBe(300);
  });

  it("job que não existe na execução dá null (nada de zero inventado)", () => {
    expect(tempoTotal(e, "outro-job")).toBeNull();
  });
});

describe("pareceFalhaDeAmbiente", () => {
  it.each([
    ["toomanyrequests: You have reached your pull rate limit", true],
    ["Error: Rate exceeded", true],
    ["API rate limit exceeded for 1.2.3.4", true],
    ["read ECONNRESET", true],
    ["Error: expect(received).toBe(expected)", false],
    ["1 failed: informativos publicos", false],
  ])("%j → %s", (trecho, esperado) => {
    expect(pareceFalhaDeAmbiente(trecho)).toBe(esperado);
  });
});

describe("classificarIntermitencia", () => {
  const sucesso = { numero: 1, conclusao: "success" };
  const falha = (etapaQueFalhou: string, extras = {}) => ({ numero: 1, conclusao: "failure", etapaQueFalhou, ...extras });

  it("falha que passou ao reexecutar (tentativa > 1) é intermitente; a causa vem da etapa", () => {
    const e = execucao({
      conteudo: "c1",
      tentativas: [falha("e2e"), { numero: 2, conclusao: "success" }],
    });
    const r = classificarIntermitencia([e]);
    expect(r.intermitentes).toEqual([{ conteudo: "c1", etapa: "e2e", causa: "do-teste" }]);
  });

  it("falha de etapa de ambiente (subir o Supabase) é do ambiente de teste", () => {
    const a = execucao({ conteudo: "c2", tentativas: [falha("supabase-start")] });
    const b = execucao({ conteudo: "c2", tentativas: [sucesso] });
    expect(classificarIntermitencia([a, b]).intermitentes).toEqual([{ conteudo: "c2", etapa: "supabase-start", causa: "do-ambiente" }]);
  });

  it("o sinal de ambiente no log ('Rate exceeded') vale mais que a etapa", () => {
    const e = execucao({
      conteudo: "c3",
      tentativas: [falha("e2e", { sinalDeAmbiente: true }), { numero: 2, conclusao: "success" }],
    });
    expect(classificarIntermitencia([e]).intermitentes[0].causa).toBe("do-ambiente");
  });

  it("falha REAL (o código mudou e só então passou) não entra na taxa", () => {
    const quebrada = execucao({ conteudo: "c4", tentativas: [falha("unitarios")] });
    const corrigida = execucao({ conteudo: "c5", tentativas: [sucesso] }); // outro conteúdo
    const r = classificarIntermitencia([quebrada, corrigida]);
    expect(r.intermitentes).toEqual([]);
    expect(r.reais).toBe(1);
    expect(r.taxa).toBe(0);
  });

  it("mesmo conteúdo com resultados diferentes é intermitente, em qualquer ordem (passou e depois falhou também)", () => {
    const passou = execucao({ conteudo: "c6", tentativas: [sucesso] });
    const falhou = execucao({ conteudo: "c6", tentativas: [falha("pgtap")] });
    expect(classificarIntermitencia([passou, falhou]).intermitentes).toEqual([{ conteudo: "c6", etapa: "pgtap", causa: "do-teste" }]);
  });

  it("execução cancelada não conta como verificação nem como falha", () => {
    const cancelada = execucao({ conteudo: "c7", tentativas: [{ numero: 1, conclusao: "cancelled" }] });
    const r = classificarIntermitencia([cancelada]);
    expect(r.conteudosVerificados).toBe(0);
    expect(r.taxa).toBe(0);
  });

  it("a taxa é intermitentes ÷ conteúdos verificados, em %", () => {
    const lista = [
      execucao({ conteudo: "a", tentativas: [falha("e2e"), { numero: 2, conclusao: "success" }] }), // intermitente
      execucao({ conteudo: "b", tentativas: [sucesso] }),
      execucao({ conteudo: "c", tentativas: [sucesso] }),
      execucao({ conteudo: "d", tentativas: [falha("lint")] }), // real
      execucao({ conteudo: "e", tentativas: [sucesso] }),
    ];
    const r = classificarIntermitencia(lista);
    expect(r.conteudosVerificados).toBe(5);
    expect(r.intermitentes).toHaveLength(1);
    expect(r.taxa).toBe(20);
  });
});

describe("execucoesRepetidas: o mesmo conteúdo verificado mais de uma vez no mesmo fluxo", () => {
  it("PR e depois push do mesmo conteúdo contam uma repetição", () => {
    const pr = execucao({ conteudo: "X", evento: "pull_request", tentativas: [{ numero: 1, conclusao: "success" }] });
    const push = execucao({ conteudo: "X", evento: "push", tentativas: [{ numero: 1, conclusao: "success" }] });
    const outra = execucao({ conteudo: "Y", tentativas: [{ numero: 1, conclusao: "success" }] });
    const r = execucoesRepetidas([pr, push, outra]);
    expect(r.extras).toBe(1);
    expect(r.grupos).toEqual([{ fluxo: "CI", conteudo: "X", execucoes: [pr.id, push.id] }]);
  });

  it("fluxos diferentes com o mesmo conteúdo não são repetição (cada um faz um trabalho)", () => {
    const ci = execucao({ conteudo: "X", fluxo: "CI", tentativas: [{ numero: 1, conclusao: "success" }] });
    const migracoes = execucao({ conteudo: "X", fluxo: "Migrações", tentativas: [{ numero: 1, conclusao: "success" }] });
    expect(execucoesRepetidas([ci, migracoes]).extras).toBe(0);
  });

  it("reexecução da MESMA execução (tentativa 2) não é repetição: isso é intermitência", () => {
    const e = execucao({ conteudo: "X", tentativas: [{ numero: 1, conclusao: "failure" }, { numero: 2, conclusao: "success" }] });
    expect(execucoesRepetidas([e]).extras).toBe(0);
  });
});

describe("resumirExecucoes", () => {
  const verde = (e2e: number, espera: number) =>
    execucao({
      conteudo: `c${e2e}`,
      tentativas: [{ numero: 1, conclusao: "success" }],
      criadaEm: hora(0),
      jobs: [job("verificar", espera, espera + 100 + e2e, [etapa("Run npm ci", espera, espera + 10), etapa("Testes ponta a ponta", espera + 10, espera + 10 + e2e)])],
    });

  it("traz mediana e faixa por etapa, do total e da espera, separados", () => {
    const r = resumirExecucoes([verde(700, 20), verde(720, 30), verde(710, 25)], "verificar");
    expect(r.etapas.e2e).toEqual({ valor: 710, faixa: { min: 700, max: 720 }, repeticoes: 3 });
    expect(r.etapas["npm-ci"].valor).toBe(10);
    expect(r.total.valor).toBe(810); // 100 + 710
    expect(r.espera).toEqual({ valor: 25, faixa: { min: 20, max: 30 }, repeticoes: 3 });
  });

  it("a espera ignora execuções reexecutadas (a tentativa 2 começa horas depois, quando alguém clica)", () => {
    const reexecutada = execucao({
      conteudo: "r",
      tentativas: [{ numero: 1, conclusao: "failure" }, { numero: 2, conclusao: "success" }],
      criadaEm: hora(0),
      jobs: [job("verificar", 43012, 43312)],
    });
    const r = resumirExecucoes([verde(700, 20), reexecutada], "verificar");
    expect(r.espera).toEqual({ valor: 20, faixa: { min: 20, max: 20 }, repeticoes: 1 });
    expect(r.total.repeticoes).toBe(2); // o tempo de execução dela continua valendo
  });

  it("sem nenhuma espera confiável, a espera é null (nada de número inventado)", () => {
    const reexecutada = execucao({
      conteudo: "r",
      tentativas: [{ numero: 1, conclusao: "failure" }, { numero: 2, conclusao: "success" }],
      criadaEm: hora(0),
      jobs: [job("verificar", 43012, 43312)],
    });
    expect(resumirExecucoes([reexecutada], "verificar").espera).toBeNull();
  });
});
