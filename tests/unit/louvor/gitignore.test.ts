// T001: protege contra o vazamento de dados reais por descuido.
// O repositório é público (ADR 0004): os dados reais de um mês (nomes, famílias, dependências,
// respostas) ficam só em `dados-locais/`, na máquina do mantenedor. Se esta linha sumir do
// `.gitignore`, um `git add .` poderia publicá-los; por isso o teste falha.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe(".gitignore protege os dados reais do Louvor", () => {
  const linhas = readFileSync(path.resolve(__dirname, "../../../.gitignore"), "utf8")
    .split("\n")
    .map((l) => l.trim());

  it("ignora a pasta dados-locais/ inteira", () => {
    expect(linhas).toContain("/dados-locais/");
  });

  it("não reabre nenhum arquivo de dados-locais/ por exceção", () => {
    const excecoes = linhas.filter((l) => l.startsWith("!") && l.includes("dados-locais"));
    expect(excecoes).toEqual([]);
  });
});
