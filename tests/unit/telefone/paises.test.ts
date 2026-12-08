import { describe, expect, it } from "vitest";
import { listarPaises } from "@/lib/telefone/paises";

describe("listarPaises", () => {
  const lista = listarPaises();
  it("começa pelo Brasil e depois vem em ordem alfabética em português", () => {
    expect(lista[0]).toMatchObject({ iso: "BR", ddi: "55", nome: "Brasil" });
    const nomes = lista.slice(1).map((p) => p.nome);
    expect(nomes).toEqual([...nomes].sort((a, b) => a.localeCompare(b, "pt-BR")));
  });
  it("traz o código do país e um exemplo de celular", () => {
    const pt = lista.find((p) => p.iso === "PT");
    expect(pt).toMatchObject({ ddi: "351", nome: "Portugal" });
    expect(pt?.exemplo).toBe("+351 912 345 678");
  });
  it("tem mais de 200 países e nenhum repetido", () => {
    expect(lista.length).toBeGreaterThan(200);
    expect(new Set(lista.map((p) => p.iso)).size).toBe(lista.length);
  });
});
