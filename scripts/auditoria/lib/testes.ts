// Resumo do tempo dos testes a partir do relatório JSON do Playwright e do Vitest (feature 009,
// contrato de medições, item 6: "quanto cada grupo de testes contribui"). Só lógica pura.
// Guarda arquivos, segundos e contagens: nunca o texto das mensagens de erro (podem trazer dados).

export type Rodada = {
  duracaoS: number;
  testes: number;
  arquivos: number;
  passaram: number;
  falharam: number;
  pulados: number;
  /** Segundos por arquivo de teste, do mais lento ao mais rápido. */
  porArquivoS: { arquivo: string; segundos: number }[];
  /** Arquivos com teste que falhou (só o nome do arquivo). */
  arquivosComFalha: string[];
};

type NoPlaywright = {
  file?: string;
  specs?: { file: string; tests: { status: string; results: { duration: number }[] }[] }[];
  suites?: NoPlaywright[];
};

type RelatorioPlaywright = { stats: { duration: number }; suites: NoPlaywright[] };

const arredondar = (n: number) => Math.round(n * 10) / 10;

export function resumirPlaywright(relatorio: RelatorioPlaywright): Rodada {
  const porArquivo = new Map<string, number>();
  const comFalha = new Set<string>();
  let testes = 0;
  let passaram = 0;
  let falharam = 0;
  let pulados = 0;

  const percorrer = (no: NoPlaywright) => {
    for (const spec of no.specs ?? []) {
      for (const t of spec.tests) {
        testes++;
        const ms = t.results.reduce((soma, r) => soma + r.duration, 0);
        porArquivo.set(spec.file, (porArquivo.get(spec.file) ?? 0) + ms);
        if (t.status === "expected" || t.status === "flaky") passaram++;
        else if (t.status === "skipped") pulados++;
        else {
          falharam++;
          comFalha.add(spec.file);
        }
      }
    }
    for (const filho of no.suites ?? []) percorrer(filho);
  };
  for (const raiz of relatorio.suites) percorrer(raiz);

  const porArquivoS = [...porArquivo]
    .map(([arquivo, ms]) => ({ arquivo, segundos: arredondar(ms / 1000) }))
    .sort((a, b) => b.segundos - a.segundos || a.arquivo.localeCompare(b.arquivo));
  return {
    duracaoS: arredondar(relatorio.stats.duration / 1000),
    testes,
    arquivos: porArquivo.size,
    passaram,
    falharam,
    pulados,
    porArquivoS,
    arquivosComFalha: [...comFalha].sort(),
  };
}

type RelatorioVitest = {
  numTotalTests: number;
  numPassedTests: number;
  numFailedTests: number;
  testResults: { name: string; startTime: number; endTime: number; assertionResults: unknown[] }[];
};

export function resumirVitest(relatorio: RelatorioVitest, raiz: string): Rodada {
  const prefixo = raiz.endsWith("/") ? raiz : `${raiz}/`;
  const porArquivoS = relatorio.testResults
    .map((r) => ({ arquivo: r.name.replace(prefixo, ""), segundos: arredondar((r.endTime - r.startTime) / 1000) }))
    .sort((a, b) => b.segundos - a.segundos || a.arquivo.localeCompare(b.arquivo));
  return {
    // Os arquivos rodam em paralelo: a duração "de parede" não está no relatório; a soma serve só para repartir.
    duracaoS: arredondar(porArquivoS.reduce((soma, a) => soma + a.segundos, 0)),
    testes: relatorio.numTotalTests,
    arquivos: relatorio.testResults.length,
    passaram: relatorio.numPassedTests,
    falharam: relatorio.numFailedTests,
    pulados: relatorio.numTotalTests - relatorio.numPassedTests - relatorio.numFailedTests,
    porArquivoS,
    arquivosComFalha: [],
  };
}
