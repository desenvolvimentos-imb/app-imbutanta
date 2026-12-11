import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EVENTOS_CONTADOR, NAVEGADORES_CONTADOR, SISTEMAS_CONTADOR, valoresDoContador } from "@/lib/instalacao/eventos";
import { detectarAparelho } from "@/lib/instalacao/detectar";

// Espelho: os valores do código são os mesmos dos `check` da migração (o banco é quem decide).
describe("contadores: espelho com o banco", () => {
  const sql = readFileSync("supabase/migrations/20261215120001_instalacao_contadores.sql", "utf8");
  const valoresDoCheck = (coluna: string) => {
    const m = sql.match(new RegExp(`${coluna} text not null check \\(${coluna} in \\(([^)]*)\\)\\)`));
    expect(m, `check de ${coluna}`).not.toBeNull();
    return m![1].split(",").map((v) => v.trim().replace(/'/g, ""));
  };
  it("sistema, navegador e evento", () => {
    expect(valoresDoCheck("sistema")).toEqual([...SISTEMAS_CONTADOR]);
    expect(valoresDoCheck("navegador")).toEqual([...NAVEGADORES_CONTADOR]);
    expect(valoresDoCheck("evento")).toEqual([...EVENTOS_CONTADOR]);
  });
  it("só sistema e navegador saem do aparelho, nunca o texto do navegador", () => {
    const d = detectarAparelho({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) Version/17.4 Safari/604.1", maxTouchPoints: 5, emTelaCheia: false });
    expect(Object.keys(valoresDoContador(d)).sort()).toEqual(["navegador", "sistema"]);
  });
});
