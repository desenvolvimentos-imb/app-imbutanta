// Leitura dos arquivos da CI (mapa de áreas, durações) e do disco. Só Node, sem dependências.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const CAMINHO_MAPA = path.join(RAIZ, ".github", "mapa-de-areas.json");
export const CAMINHO_DURACOES = path.join(RAIZ, ".github", "duracoes-e2e.json");

export const lerJson = (caminho) => JSON.parse(readFileSync(caminho, "utf8"));
export const lerMapa = () => lerJson(CAMINHO_MAPA);
export function lerDuracoes() {
  try {
    return lerJson(CAMINHO_DURACOES);
  } catch {
    return { padrao_segundos: 30, arquivos: {} }; // sem durações: todos pesam o mesmo (nunca falha)
  }
}

/** Caminhos (relativos à raiz, com `/`) de todos os arquivos sob uma pasta, ignorando pastas de dependências. */
export function listarArquivos(pasta = ".") {
  const saida = [];
  const andar = (relativo) => {
    for (const nome of readdirSync(path.join(RAIZ, relativo))) {
      if (["node_modules", ".next", ".git", "test-results", "playwright-report", ".auditoria-local"].includes(nome)) continue;
      const filho = relativo === "." ? nome : `${relativo}/${nome}`;
      if (statSync(path.join(RAIZ, filho)).isDirectory()) andar(filho);
      else saida.push(filho);
    }
  };
  andar(pasta);
  return saida.sort();
}

/** Todos os arquivos de teste ponta a ponta que existem. */
export const listarE2e = () => listarArquivos("tests/e2e").filter((arquivo) => arquivo.endsWith(".spec.ts"));
