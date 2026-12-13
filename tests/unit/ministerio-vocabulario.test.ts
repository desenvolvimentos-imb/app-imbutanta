// 027: o ministério tem três abas (Escalas, Equipe, Ajustes). Os nomes antigos das telas não podem voltar à interface.
// "Gerar escalas" continua sendo o texto do botão que dispara a geração (dentro de "Gerar a partir da disponibilidade"); o proibido
// é usá-lo como nome de DESTINO (link ou título de tela).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RAIZ = process.cwd();

function fontes(): string[] {
  const saida = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "src"], { cwd: RAIZ, encoding: "utf8" });
  return saida.split("\n").filter((a) => /\.(ts|tsx)$/.test(a));
}

const PROIBIDAS: [RegExp, string][] = [
  [/escalas automáticas/i, "Escalas automáticas"],
  [/Louvor: escalas/, "Louvor: escalas automáticas"],
  [/Cadastros de apoio/, "Cadastros de apoio"],
  [/Funções e aptidões</, "Funções e aptidões (como rótulo de link)"],
  [/rotulo: "Gerar escalas"|<h1[^>]*>\s*Gerar escalas\s*<|titulo="Gerar escalas"/, "Gerar escalas como destino"],
];

describe("vocabulário do ministério (027)", () => {
  it("nenhuma tela usa os nomes antigos", () => {
    const achados: string[] = [];
    for (const arquivo of fontes()) {
      const texto = readFileSync(`${RAIZ}/${arquivo}`, "utf8");
      for (const [regra, nome] of PROIBIDAS) if (regra.test(texto)) achados.push(`${arquivo}: ${nome}`);
    }
    expect(achados).toEqual([]);
  });

  it("os endereços antigos não aparecem como destino de link", () => {
    const antigos = [/["'`]\/ministerios\/[^"'`]*\/louvor\/(cadastros|conferencia|relatorio|limitacoes)\b/, /\/ministerios\/\$\{[^}]+\}\/(funcoes|escalas)["'`]/];
    const achados: string[] = [];
    for (const arquivo of fontes()) {
      if (arquivo === "src/app/(app)/ministerios/[id]/funcoes/acoes.ts") continue;
      const texto = readFileSync(`${RAIZ}/${arquivo}`, "utf8");
      for (const regra of antigos) if (regra.test(texto)) achados.push(`${arquivo}: ${regra}`);
    }
    expect(achados).toEqual([]);
  });
});
