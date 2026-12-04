// Resumo do tempo dos testes a partir dos relatórios JSON do Playwright e do Vitest
// (feature 009; contrato de medições, itens 6 e 9). Relatórios de exemplo, fictícios.
import { describe, expect, it } from "vitest";
import { resumirPlaywright, resumirVitest } from "../../../scripts/auditoria/lib/testes";

const teste = (status: string, ...duracoes: number[]) => ({ status, results: duracoes.map((duration) => ({ duration })) });

describe("resumirPlaywright", () => {
  const relatorio = {
    stats: { duration: 12_345 },
    suites: [
      {
        file: "a.spec.ts",
        specs: [{ file: "a.spec.ts", tests: [teste("expected", 2000)] }],
        suites: [{ specs: [{ file: "a.spec.ts", tests: [teste("expected", 1000), teste("unexpected", 500, 600)] }] }],
      },
      { file: "b.spec.ts", specs: [{ file: "b.spec.ts", tests: [teste("skipped"), teste("flaky", 100, 4000)] }] },
    ],
  };

  it("soma segundos por arquivo, inclusive das suítes aninhadas e das novas tentativas", () => {
    const r = resumirPlaywright(relatorio);
    expect(r.porArquivoS).toEqual([
      { arquivo: "a.spec.ts", segundos: 4.1 },
      { arquivo: "b.spec.ts", segundos: 4.1 },
    ]);
  });

  it("conta passaram, falharam e pulados; teste intermitente (flaky) passou", () => {
    const r = resumirPlaywright(relatorio);
    expect(r).toMatchObject({ testes: 5, arquivos: 2, passaram: 3, falharam: 1, pulados: 1, duracaoS: 12.3 });
  });

  it("guarda só o nome do arquivo de quem falhou, nunca a mensagem", () => {
    const r = resumirPlaywright(relatorio);
    expect(r.arquivosComFalha).toEqual(["a.spec.ts"]);
    expect(JSON.stringify(r)).not.toMatch(/error|message/i);
  });
});

describe("resumirVitest", () => {
  const relatorio = {
    numTotalTests: 10,
    numPassedTests: 9,
    numFailedTests: 0,
    testResults: [
      { name: "/repo/tests/unit/lento.test.ts", startTime: 1000, endTime: 4000, assertionResults: [] },
      { name: "/repo/tests/unit/rapido.test.ts", startTime: 1000, endTime: 1500, assertionResults: [] },
    ],
  };

  it("tira a raiz do caminho e ordena do mais lento ao mais rápido", () => {
    const r = resumirVitest(relatorio, "/repo");
    expect(r.porArquivoS).toEqual([
      { arquivo: "tests/unit/lento.test.ts", segundos: 3 },
      { arquivo: "tests/unit/rapido.test.ts", segundos: 0.5 },
    ]);
  });

  it("a duração é a soma dos arquivos (rodam em paralelo) e o que não passou nem falhou conta como pulado", () => {
    const r = resumirVitest(relatorio, "/repo/");
    expect(r).toMatchObject({ duracaoS: 3.5, testes: 10, arquivos: 2, passaram: 9, falharam: 0, pulados: 1 });
  });
});
