import { describe, expect, it } from "vitest";
import { mensagemTelefone } from "@/lib/telefone/mensagens";

describe("mensagemTelefone", () => {
  it("cada motivo do modo brasileiro tem texto próprio e termina com o exemplo", () => {
    const vistos = new Set<string>();
    for (const motivo of ["vazio", "formato", "tamanho", "ddd", "fixo", "repetido"] as const) {
      const m = mensagemTelefone(motivo, { modo: "br" });
      expect(m).toBeTruthy();
      expect(vistos.has(m)).toBe(false);
      vistos.add(m);
    }
    expect(mensagemTelefone("ddd", { modo: "br" })).toContain("(11) 95673-2628");
    expect(mensagemTelefone("fixo", { modo: "br" })).toMatch(/fixo/i);
  });
  it("no modo internacional, país, código local e número dizem o que está errado", () => {
    expect(mensagemTelefone("pais", { modo: "internacional" })).toMatch(/país/i);
    expect(mensagemTelefone("codigo_local", { modo: "internacional", paisNome: "Portugal", exemplo: "+351 912 345 678" })).toMatch(/código/i);
    expect(mensagemTelefone("numero", { modo: "internacional", paisNome: "Portugal", exemplo: "+351 912 345 678" })).toContain("Portugal");
    expect(mensagemTelefone("numero", { modo: "internacional", paisNome: "Portugal", exemplo: "+351 912 345 678" })).toContain("+351 912 345 678");
  });
  it("nunca mostra texto técnico", () => {
    for (const motivo of ["vazio", "formato", "tamanho", "ddd", "fixo", "repetido", "pais", "codigo_local", "numero"] as const) {
      expect(mensagemTelefone(motivo, { modo: "br" })).not.toMatch(/E\.164|regex|null|undefined/i);
    }
  });
});
