// T038 (feature 019): dispensar o cartão "Comece por aqui" fica SÓ no aparelho e volta quando a trilha muda (RF-024). Sem rede: o módulo nem importa `fetch`.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assinaturaDaTrilha, CHAVE_DISPENSADA, dispensar, foiDispensada } from "@/lib/trilhas/dispensar";

function memoria() {
  const dados = new Map<string, string>();
  return { getItem: (k: string) => dados.get(k) ?? null, setItem: (k: string, v: string) => void dados.set(k, v), dados };
}

describe("dispensar o cartão Comece por aqui", () => {
  it("não vem dispensado; depois de dispensar, lembra", () => {
    const onde = memoria();
    const a = assinaturaDaTrilha("t1", 1);
    expect(foiDispensada(a, onde)).toBe(false);
    dispensar(a, onde);
    expect(foiDispensada(a, onde)).toBe(true);
    expect(onde.dados.get(CHAVE_DISPENSADA)).toBe("t1:1");
  });
  it("a trilha mudou (versão nova) ou outra foi marcada: o cartão volta", () => {
    const onde = memoria();
    dispensar(assinaturaDaTrilha("t1", 1), onde);
    expect(foiDispensada(assinaturaDaTrilha("t1", 2), onde)).toBe(false);
    expect(foiDispensada(assinaturaDaTrilha("t2", 1), onde)).toBe(false);
  });
  it("armazenamento bloqueado não derruba nada", () => {
    const quebrado = { getItem: () => { throw new Error("bloqueado"); }, setItem: () => { throw new Error("bloqueado"); } };
    expect(foiDispensada("x", quebrado)).toBe(false);
    expect(() => dispensar("x", quebrado)).not.toThrow();
    expect(foiDispensada("x", null)).toBe(false);
  });
  it("nada vai ao servidor: o módulo não usa rede nem cookies", () => {
    const fonte = readFileSync("src/lib/trilhas/dispensar.ts", "utf8");
    expect(fonte).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|document\.cookie|supabase/);
  });
});
