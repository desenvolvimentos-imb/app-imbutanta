// Máscara do celular brasileiro: (11) 95673-2628. A máscara só REFORMATA o que a pessoa digita; nunca recusa tecla.
import { describe, expect, it } from "vitest";
import { aplicarMascaraBr, posicaoDoCursor, soDigitos } from "@/lib/telefone/mascara-br";

describe("soDigitos", () => {
  it("tira tudo o que não é número", () => {
    expect(soDigitos("(11) 95673-2628")).toBe("11956732628");
    expect(soDigitos("abc 12 x3")).toBe("123");
  });
});

describe("aplicarMascaraBr", () => {
  it("formata aos poucos, enquanto a pessoa digita", () => {
    expect(aplicarMascaraBr("")).toBe("");
    expect(aplicarMascaraBr("1")).toBe("(1");
    expect(aplicarMascaraBr("11")).toBe("(11");
    expect(aplicarMascaraBr("119")).toBe("(11) 9");
    expect(aplicarMascaraBr("1195673")).toBe("(11) 95673");
    expect(aplicarMascaraBr("11956732")).toBe("(11) 95673-2");
    expect(aplicarMascaraBr("11956732628")).toBe("(11) 95673-2628");
  });
  it("limita a 11 dígitos", () => {
    expect(aplicarMascaraBr("1195673262899")).toBe("(11) 95673-2628");
  });
  it("aceita texto já formatado e com letras (só os números valem)", () => {
    expect(aplicarMascaraBr("(11) 95673-2628")).toBe("(11) 95673-2628");
    expect(aplicarMascaraBr("1a1b9")).toBe("(11) 9");
  });
});

describe("posicaoDoCursor", () => {
  it("mantém o cursor depois do mesmo número de dígitos", () => {
    // "(11) 9567|3-2628": 6 dígitos antes do cursor
    expect(posicaoDoCursor("(11) 95673-2628", 6)).toBe(9);
    expect(posicaoDoCursor("(11) 95673-2628", 0)).toBe(0);
    expect(posicaoDoCursor("(11) 95673-2628", 11)).toBe(15);
  });
});
