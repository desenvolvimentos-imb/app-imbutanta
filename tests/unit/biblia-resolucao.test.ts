import { describe, expect, it } from "vitest";
import { resolverReferencia, versoesComAlgum } from "@/lib/biblia/resolucao";
import type { ReferenciaPedida } from "@/lib/biblia/validacao";
import { CATALOGO_TESTE as C } from "../fixtures/biblia";

const joao = (...trechos: ReferenciaPedida["trechos"]): ReferenciaPedida => ({ livro: "joao", trechos });

describe("resolução por versão (FR-026)", () => {
  it("versículo único existente", () => {
    const r = resolverReferencia(joao({ capitulo: 3, inicio: 5 }), "teste-a", C);
    expect(r.trechos[0].encontrados).toEqual([5]);
    expect(r.completa).toBe(true);
  });

  it("numeração divergente: João 3.16 existe em A e falta em B, sem usar o vizinho", () => {
    const pedido = joao({ capitulo: 3, inicio: 16 });
    const a = resolverReferencia(pedido, "teste-a", C);
    const b = resolverReferencia(pedido, "teste-b", C);
    expect(a.temAlgum).toBe(true);
    expect(b.temAlgum).toBe(false);
    expect(b.trechos[0].encontrados).toEqual([]);
    expect(b.trechos[0].ausentes).toEqual([16]);
    expect(versoesComAlgum(pedido, C)).toEqual(["teste-a"]);
  });

  it("sequência com lacuna: lista encontrados e faltas", () => {
    const r = resolverReferencia(joao({ capitulo: 3, inicio: 15, fim: 18 }), "teste-b", C);
    expect(r.trechos[0].encontrados).toEqual([15, 17, 18]);
    expect(r.trechos[0].ausentes).toEqual([16]);
    expect(r.completa).toBe(false);
    expect(r.temAlgum).toBe(true);
  });

  it("intervalo além do fim lista as faltas", () => {
    const r = resolverReferencia(joao({ capitulo: 3, inicio: 19, fim: 23 }), "teste-a", C);
    expect(r.trechos[0].encontrados).toEqual([19, 20, 21]);
    expect(r.trechos[0].ausentes).toEqual([22, 23]);
  });

  it("múltiplos trechos mantêm a ordem do pedido", () => {
    const r = resolverReferencia(
      { livro: "romanos", trechos: [{ capitulo: 12, inicio: 1 }, { capitulo: 8, inicio: 1, fim: 2 }] },
      "teste-a",
      C,
    );
    expect(r.trechos.map((t) => t.capitulo)).toEqual([12, 8]);
    expect(r.trechos[1].encontrados).toEqual([1, 2]);
  });

  it("capítulo inteiro traz todos os números do capítulo da versão", () => {
    expect(resolverReferencia({ livro: "isaias", trechos: [{ capitulo: 53 }] }, "teste-a", C).trechos[0].encontrados).toHaveLength(12);
    expect(resolverReferencia(joao({ capitulo: 3 }), "teste-b", C).trechos[0].encontrados).not.toContain(16);
  });

  it("capítulo ausente na versão (Salmos 23 só em A)", () => {
    const p: ReferenciaPedida = { livro: "salmos", trechos: [{ capitulo: 23, inicio: 1 }] };
    const b = resolverReferencia(p, "teste-b", C);
    expect(b.trechos[0].capituloExiste).toBe(false);
    expect(b.temAlgum).toBe(false);
    expect(versoesComAlgum(p, C)).toEqual(["teste-a"]);
  });

  it("versão desconhecida é indisponível, não erro", () => {
    const r = resolverReferencia(joao({ capitulo: 3 }), "nao-existe", C);
    expect(r.versaoDisponivel).toBe(false);
    expect(r.temAlgum).toBe(false);
    expect(r.completa).toBe(false);
  });
});
