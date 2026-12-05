// Regra de manutenção da funcionalidade 012: largura de contêiner de página só existe nos padrões de tela e no casco.
// Se uma tela precisar de uma largura diferente, ela deve usar (ou ganhar) um padrão em src/components/padroes, e não um
// `max-w-*` próprio, para o app inteiro continuar se comportando do mesmo jeito em celular, tablet e computador.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = path.resolve(__dirname, "../../src");
const PERMITIDAS = [path.join(RAIZ, "components", "padroes"), path.join(RAIZ, "components", "casco")];
// Larguras de coluna de página. `max-w-none`, `max-w-full` e `max-w-prose` não definem coluna e são permitidas.
const PROIBIDA = /\bmax-w-(?:xs|sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl|screen-\w+|\[[^\]]+\])/;

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = path.join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.(tsx|ts)$/.test(nome) ? [caminho] : [];
  });
}

describe("larguras de contêiner", () => {
  it("nenhuma tela ou componente fora de padroes/ e casco/ define max-w de coluna", () => {
    const infratores = arquivos(RAIZ)
      .filter((f) => !PERMITIDAS.some((p) => f.startsWith(p)))
      .filter((f) => PROIBIDA.test(readFileSync(f, "utf-8")))
      .map((f) => path.relative(RAIZ, f));
    expect(infratores).toEqual([]);
  });
});
