// Texto dos líderes no cartão de "Meus ministérios" (022): o tamanho do cartão não cresce com o número de pessoas.
import { describe, expect, it } from "vitest";
import { resumirLideres, textoQuantidade } from "@/lib/ministerios/resumo";

describe("resumirLideres", () => {
  it("sem líder visível", () => expect(resumirLideres([])).toBe(""));
  it("um líder", () => expect(resumirLideres(["Ana"])).toBe("Ana"));
  it("dois líderes", () => expect(resumirLideres(["Ana", "Bia"])).toBe("Ana e Bia"));
  it("três líderes: dois nomes e mais 1", () => expect(resumirLideres(["Ana", "Bia", "Caio"])).toBe("Ana, Bia e mais 1"));
  it("muitos líderes", () => expect(resumirLideres(["A", "B", "C", "D", "E"])).toBe("A, B e mais 3"));
});

describe("textoQuantidade", () => {
  it("singular e plural", () => {
    expect(textoQuantidade(1)).toBe("1 pessoa");
    expect(textoQuantidade(60)).toBe("60 pessoas");
  });
});
