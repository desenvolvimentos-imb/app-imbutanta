// Leitura do JSON do Playwright (relator `json`): tempo por teste, mais lentos e instáveis. Só Node.

/** Achata a árvore de suítes em uma lista de testes (um por projeto: celular/computador). */
export function coletarTestes(relatorio) {
  const testes = [];
  const andar = (suite, arquivoPai) => {
    const arquivo = suite.file ?? arquivoPai;
    for (const spec of suite.specs ?? []) {
      for (const teste of spec.tests ?? []) {
        const resultados = teste.results ?? [];
        testes.push({
          arquivo: `tests/e2e/${spec.file ?? arquivo}`,
          titulo: spec.title,
          projeto: teste.projectName,
          status: teste.status, // expected | unexpected | flaky | skipped
          tentativas: resultados.length,
          // Duração da ÚLTIMA tentativa (a "de regime"); a soma de todas aparece em `duracaoTotalMs`.
          duracaoMs: resultados.at(-1)?.duration ?? 0,
          duracaoTotalMs: resultados.reduce((soma, r) => soma + (r.duration ?? 0), 0),
        });
      }
    }
    for (const filha of suite.suites ?? []) andar(filha, arquivo);
  };
  for (const suite of relatorio.suites ?? []) andar(suite, suite.file);
  return testes;
}

export const maisLentos = (testes, n = 20) => [...testes].sort((a, b) => b.duracaoMs - a.duracaoMs).slice(0, n);
export const instaveis = (testes) => testes.filter((t) => t.status === "flaky");

/** Segundos por arquivo (soma da última tentativa de cada teste). */
export function duracaoPorArquivo(testes) {
  const saida = {};
  for (const t of testes) saida[t.arquivo] = Math.round(((saida[t.arquivo] ?? 0) + t.duracaoMs / 1000) * 10) / 10;
  return saida;
}

export function resumoDoFragmento({ testes, fragmento, total, duracaoMs }) {
  const falhas = testes.filter((t) => t.status === "unexpected");
  const linhas = [
    `## e2e — fragmento ${fragmento}/${total}`,
    "",
    `${testes.length} testes em ${(duracaoMs / 1000).toFixed(0)} s: ${testes.length - falhas.length} ok, ${falhas.length} falharam, ${instaveis(testes).length} instáveis.`,
    "",
    "### 20 testes mais lentos",
    "",
    "| s | Teste | Arquivo |",
    "|---:|---|---|",
    ...maisLentos(testes).map((t) => `| ${(t.duracaoMs / 1000).toFixed(1)} | ${t.titulo} (${t.projeto}) | ${t.arquivo.replace("tests/e2e/", "")} |`),
  ];
  const instavel = instaveis(testes);
  linhas.push("", "### Testes instáveis (falharam e passaram na repetição)", "");
  if (instavel.length === 0) linhas.push("Nenhum.");
  else for (const t of instavel) linhas.push(`- ${t.titulo} (${t.projeto}) — ${t.arquivo}`);
  return linhas.join("\n") + "\n";
}
