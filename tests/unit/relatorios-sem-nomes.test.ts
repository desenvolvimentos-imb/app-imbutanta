import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// O equilíbrio das escalas (lista de pessoas) existe só na tela. A planilha e a impressão não podem ter como chegar a ele (feature 020, RF-014, risco R3).
const raiz = path.resolve(__dirname, "../..");
const ler = (arquivo: string) => readFileSync(path.join(raiz, arquivo), "utf8");

const SAIDAS = [
  "src/lib/relatorios/csv.ts",
  "src/lib/relatorios/consultas.ts",
  "src/app/(app)/relatorios/planilha/route.ts",
  "src/app/(impressao)/relatorios/imprimir/page.tsx",
  "src/components/ImpressaoRelatorio.tsx",
];

describe("a planilha e a impressão não têm como mostrar nomes", () => {
  for (const arquivo of SAIDAS) {
    it(`${arquivo} não importa o equilíbrio das escalas`, () => {
      const codigo = ler(arquivo);
      expect(codigo).not.toMatch(/from\s+["'][^"']*equilibrio["']/);
      expect(codigo).not.toMatch(/EquilibrioEscalas/);
      expect(codigo).not.toMatch(/relatorio_equilibrio/);
      expect(codigo).not.toMatch(/buscarEquilibrio/);
    });
  }
  it("só a rota de dados (a tela) chama o equilíbrio", () => {
    expect(ler("src/app/(app)/relatorios/dados/route.ts")).toMatch(/buscarEquilibrio/);
  });
  it("nenhum arquivo dos relatórios lê sexo ou telefone", () => {
    for (const arquivo of ["src/lib/relatorios/consultas.ts", "src/lib/relatorios/equilibrio.ts", "src/lib/relatorios/csv.ts"]) {
      expect(ler(arquivo)).not.toMatch(/dados_pessoais|telefone|sexo/i);
    }
  });
});
