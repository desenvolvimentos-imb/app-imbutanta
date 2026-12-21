// Confere o mapa de áreas (`.github/mapa-de-areas.json`). Sai com erro (código 1) se:
//  - o mapa tem nomes repetidos;
//  - um padrão de área (exceto os previstos), de fumaça ou global não casa NENHUM arquivo existente (caminho velho que sobrou);
//  - um arquivo `tests/e2e/**/*.spec.ts` não pertence a nenhuma área (ele nunca rodaria em PR de área);
//  - a fumaça aponta para arquivo que não existe.
// Uso: `node scripts/ci/verificar-mapa.mjs`. A mesma função roda no `npm test` (tests/unit/ci/mapa.test.ts).
import { fileURLToPath } from "node:url";
import { listarArquivos, listarE2e, lerMapa } from "./lib/arquivos.mjs";
import { casa, e2eDaArea } from "./lib/escopo.mjs";

export function verificarMapa(mapa, arquivos = listarArquivos(), e2e = listarE2e()) {
  const erros = [];
  const nomes = mapa.areas.map((a) => a.nome);
  for (const nome of new Set(nomes.filter((n, i) => nomes.indexOf(n) !== i))) erros.push(`área repetida: ${nome}`);

  const semArquivo = (padroes, onde) => {
    for (const padrao of padroes ?? []) {
      if (!arquivos.some((arquivo) => casa(padrao, arquivo))) erros.push(`${onde}: o padrão \`${padrao}\` não casa nenhum arquivo existente`);
    }
  };
  for (const area of mapa.areas) {
    const previstos = new Set(area.previstos);
    const padroes = new Set([...(area.codigo ?? []), ...(area.e2e ?? [])]);
    for (const padrao of previstos) {
      if (!padroes.has(padrao)) erros.push(`área ${area.nome}: padrão previsto \`${padrao}\` fora de codigo e e2e`);
    }
    semArquivo(area.codigo?.filter((padrao) => !previstos.has(padrao)), `área ${area.nome} (codigo)`);
    semArquivo(area.e2e?.filter((padrao) => !previstos.has(padrao)), `área ${area.nome} (e2e)`);
  }
  semArquivo(mapa.globais, "globais");
  semArquivo(mapa.semEfeito, "semEfeito");

  for (const arquivo of mapa.fumaca) if (!e2e.includes(arquivo)) erros.push(`fumaça: \`${arquivo}\` não existe`);
  for (const arquivo of e2e) {
    if (!mapa.areas.some((area) => e2eDaArea(area, [arquivo]).length > 0)) {
      erros.push(`e2e sem área: \`${arquivo}\` (acrescente-o a uma área em .github/mapa-de-areas.json)`);
    }
  }
  return erros;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const erros = verificarMapa(lerMapa());
  if (erros.length > 0) {
    console.error(`Mapa de áreas com ${erros.length} problema(s):\n- ${erros.join("\n- ")}`);
    process.exit(1);
  }
  console.log("Mapa de áreas ok.");
}
