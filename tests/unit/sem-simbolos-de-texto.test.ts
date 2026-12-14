// Regra de manutenção da funcionalidade 028 (RF-021 a RF-023): nenhum símbolo de texto (`◆ ● ■ ▲ ★ ✓ ✗ ⓘ ◇`) faz papel de ícone em
// `src/`. O ícone é o desenhado de `components/base/Icone.tsx` (traço do app, `currentColor`), sempre decorativo e acompanhado de
// texto. Comentários ficam de fora (podem citar o símbolo para explicar a troca). O arquivo de leitura da cópia dos dados e a
// impressão dos relatórios continuam sóbrios, em texto puro, por isso são exceção. Mesmo espírito do `sem-cores-antigas`.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = path.resolve(__dirname, "../../src");
const EXCECOES = [path.join(RAIZ, "lib", "meus-dados", "arquivo-leitura.ts"), path.join(RAIZ, "app", "(impressao)")];
const SIMBOLOS = /[◆●■▲★✓✗ⓘ◇]/;

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = path.join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.(ts|tsx)$/.test(nome) ? [caminho] : [];
  });
}

/**
 * Troca comentários (`// …` e `/* … *​/`) por espaços, preservando as quebras de linha (os números de linha continuam certos).
 * Respeita textos entre aspas e crases, para não tratar o `//` de um endereço como comentário. Aspas simples e duplas acabam
 * no fim da linha: um apóstrofo solto em texto de JSX não "abre" um texto que engoliria o resto do arquivo.
 */
function semComentarios(codigo: string): string {
  let saida = "";
  let i = 0;
  while (i < codigo.length) {
    const c = codigo[i];
    const d = codigo[i + 1];
    if (c === "/" && d === "/") {
      while (i < codigo.length && codigo[i] !== "\n") i++;
    } else if (c === "/" && d === "*") {
      const fim = codigo.indexOf("*/", i + 2);
      const ate = fim === -1 ? codigo.length : fim + 2;
      saida += codigo.slice(i, ate).replace(/[^\n]/g, " ");
      i = ate;
    } else if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < codigo.length && codigo[j] !== c && (c === "`" || codigo[j] !== "\n")) j += codigo[j] === "\\" ? 2 : 1;
      saida += codigo.slice(i, j + 1);
      i = j + 1;
    } else {
      saida += c;
      i++;
    }
  }
  return saida;
}

describe("símbolos de texto", () => {
  it("o removedor de comentários mantém o código e tira só os comentários", () => {
    const codigo = ['const a = "★"; // ◆ no fim', "/* ● em bloco", "   ■ */", 'const b = "http://x"; const c = `▲`;'].join("\n");
    const limpo = semComentarios(codigo);
    expect(limpo).toContain('"★"');
    expect(limpo).toContain('"http://x"');
    expect(limpo).toContain("`▲`");
    expect(limpo).not.toMatch(/[◆●■]/);
    expect(limpo.split("\n")).toHaveLength(codigo.split("\n").length);
  });

  it("nenhum .ts/.tsx de src/ usa ◆ ● ■ ▲ ★ ✓ ✗ ⓘ ◇ fora de comentários", () => {
    const infratores = arquivos(RAIZ)
      .filter((f) => !EXCECOES.some((e) => f === e || f.startsWith(e + path.sep)))
      .flatMap((f) =>
        semComentarios(readFileSync(f, "utf-8"))
          .split("\n")
          .map((linha, i) => ({ f, i: i + 1, achou: SIMBOLOS.exec(linha) }))
          .filter((x) => x.achou)
          .map((x) => `${path.relative(RAIZ, x.f)}:${x.i} (${x.achou![0]})`),
      );
    expect(infratores).toEqual([]);
  });
});
