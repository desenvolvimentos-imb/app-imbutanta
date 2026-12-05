// Normalização do que a pessoa digita ou COLA, no modo brasileiro e no internacional.
import { describe, expect, it } from "vitest";
import { normalizarBr, normalizarInternacional, paraE164Br } from "@/lib/telefone/normalizar";

describe("normalizarBr", () => {
  it("aceita colar nos formatos mais comuns", () => {
    expect(normalizarBr("+55 11 95673-2628")).toBe("11956732628");
    expect(normalizarBr("11 95673 2628")).toBe("11956732628");
    expect(normalizarBr("(11) 95673-2628")).toBe("11956732628");
    expect(normalizarBr("0055 11 95673-2628")).toBe("11956732628");
    expect(normalizarBr("55 11 95673-2628")).toBe("11956732628");
    expect(normalizarBr("+55 (11) 95673.2628")).toBe("11956732628");
  });
  it("não tira o 55 quando ele é o DDD (número de 10 ou 11 dígitos)", () => {
    expect(normalizarBr("55 98765-4321")).toBe("55987654321"); // DDD 55 (RS)
    expect(normalizarBr("(55) 3333-4444")).toBe("5533334444");
  });
  it("deixa letras para a validação recusar (não as apaga em silêncio)", () => {
    expect(normalizarBr("11 9567a2628")).toBe("119567a2628");
  });
  it("vazio continua vazio", () => {
    expect(normalizarBr("   ")).toBe("");
  });
});

describe("paraE164Br", () => {
  it("monta o número padronizado com o código do país", () => {
    expect(paraE164Br("11956732628")).toBe("+5511956732628");
  });
});

describe("normalizarInternacional", () => {
  it("tira espaços, traços e parênteses", () => {
    expect(normalizarInternacional("912 345-678", "351")).toEqual({ nacional: "912345678", paisDiferente: false });
  });
  it("remove o código do país quando a pessoa o digita de novo com + ou 00", () => {
    expect(normalizarInternacional("+351 912 345 678", "351")).toEqual({ nacional: "912345678", paisDiferente: false });
    expect(normalizarInternacional("00351912345678", "351")).toEqual({ nacional: "912345678", paisDiferente: false });
  });
  it("avisa quando o código colado é de OUTRO país (não troca o país sozinho)", () => {
    expect(normalizarInternacional("+55 11 95673-2628", "351")).toEqual({ nacional: "5511956732628", paisDiferente: true });
  });
  it("sem + nem 00, não mexe no começo (o número pode começar igual ao código)", () => {
    expect(normalizarInternacional("351 123 456", "351")).toEqual({ nacional: "351123456", paisDiferente: false });
  });
});
