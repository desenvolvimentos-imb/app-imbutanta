import { describe, expect, it } from "vitest";
import { validarTelefone } from "@/lib/telefone/validar";

const intl = (numero: string, pais?: string) => validarTelefone({ modo: "internacional", numero, pais });

describe("telefone internacional: motivos de recusa", () => {
  it("aceita celular de Portugal, com ou sem espaços", () => {
    expect(intl("912 345 678", "PT")).toEqual({ ok: true, e164: "+351912345678", pais: "PT" });
    expect(intl("912345678", "PT")).toMatchObject({ ok: true, e164: "+351912345678" });
  });
  it("sem país escolhido: motivo país", () => {
    expect(intl("912345678", undefined)).toMatchObject({ ok: false, motivo: "pais", campo: "pais" });
    expect(intl("912345678", "ZZ")).toMatchObject({ ok: false, motivo: "pais" });
  });
  it("número impossível: motivo número, com o nome do país", () => {
    const r = intl("12345", "PT");
    expect(r).toMatchObject({ ok: false, motivo: "numero", campo: "telefone" });
    if (!r.ok) expect(r.mensagem).toContain("Portugal");
  });
  it("número com letras: motivo formato", () => {
    expect(intl("91234abcd", "PT")).toMatchObject({ ok: false, motivo: "formato" });
  });
  it("fixo onde o país distingue: motivo fixo", () => {
    expect(intl("21 123 4567", "PT")).toMatchObject({ ok: false, motivo: "fixo" });
  });
  it("vazio: motivo vazio", () => {
    expect(intl("   ", "PT")).toMatchObject({ ok: false, motivo: "vazio" });
  });
  it("tamanho certo mas código local inexistente: motivo código local", () => {
    expect(intl("812345678", "PT")).toMatchObject({ ok: false, motivo: "codigo_local" });
  });
});

describe("telefone internacional: código do país digitado de novo", () => {
  it("remove o código repetido (351 ou +351 ou 00351)", () => {
    for (const n of ["351912345678", "+351 912 345 678", "00351 912 345 678"]) {
      expect(intl(n, "PT")).toMatchObject({ ok: true, e164: "+351912345678" });
    }
  });
  it("código colado de outro país: motivo país", () => {
    expect(intl("+55 11 95673-2628", "PT")).toMatchObject({ ok: false, motivo: "pais", campo: "pais" });
  });
});
