// Validação no servidor: mensagens por motivo e equivalência com a biblioteca para o celular de exemplo de CADA país.
import { describe, expect, it } from "vitest";
import { getCountries, getExampleNumber } from "libphonenumber-js/max";
import exemplos from "libphonenumber-js/examples.mobile.json";
import { validarTelefone } from "@/lib/telefone/validar";

const br = (numero: string) => validarTelefone({ modo: "br", numero });
const fora = (pais: string, numero: string) => validarTelefone({ modo: "internacional", pais, numero });

describe("modo brasileiro", () => {
  it("aceita celular válido e devolve o E.164", () => {
    expect(br("(11) 95673-2628")).toEqual({ ok: true, e164: "+5511956732628", pais: "BR" });
    expect(br("+55 21 98765-4321")).toEqual({ ok: true, e164: "+5521987654321", pais: "BR" });
  });
  it.each([
    ["", "vazio"],
    ["11 9567a2628", "formato"],
    ["(11) 9567-262", "tamanho"],
    ["(11) 95673-26289", "tamanho"],
    ["(20) 95673-2628", "ddd"],
    ["(00) 95673-2628", "ddd"],
    ["(11) 3456-7890", "fixo"],
    ["(11) 84567-3262", "fixo"],
    ["(11) 99999-9999", "repetido"],
    ["(11) 11111-1111", "repetido"],
  ])("recusa %s com o motivo %s", (numero, motivo) => {
    const r = br(numero);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.motivo).toBe(motivo);
      expect(r.mensagem.length).toBeGreaterThan(10);
    }
  });
  it("toda recusa mostra um exemplo do formato", () => {
    for (const n of ["", "(20) 95673-2628", "(11) 3456-7890", "abc"]) {
      const r = br(n);
      expect(!r.ok && r.mensagem).toMatch(/\(11\) 95673-2628|WhatsApp/);
    }
  });
});

describe("modo outro país", () => {
  it("aceita celular de Portugal", () => {
    expect(fora("PT", "912 345 678")).toEqual({ ok: true, e164: "+351912345678", pais: "PT" });
    expect(fora("PT", "+351 912 345 678")).toEqual({ ok: true, e164: "+351912345678", pais: "PT" });
  });
  it("recusa país que não existe", () => {
    const r = fora("ZZ", "912345678");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toBe("pais");
  });
  it("recusa vazio", () => {
    const r = fora("PT", "");
    expect(!r.ok && r.motivo).toBe("vazio");
  });
  it("recusa número com tamanho impossível", () => {
    const r = fora("PT", "12345");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(["numero", "codigo_local"]).toContain(r.motivo);
  });
  it("recusa fixo onde o país distingue celular de fixo", () => {
    const r = fora("PT", "211 234 567");
    expect(!r.ok && r.motivo).toBe("fixo");
  });
  it("recusa o código de OUTRO país colado, sem trocar o país sozinho", () => {
    const r = fora("PT", "+55 11 95673-2628");
    expect(!r.ok && r.motivo).toBe("pais");
  });
  it("a mensagem de número cita o país e traz um exemplo dele", () => {
    const r = fora("PT", "12345");
    expect(!r.ok && r.mensagem).toMatch(/\+351/);
  });
});

describe("equivalência com a biblioteca", () => {
  it("o celular de exemplo de TODOS os países é aceito", () => {
    const falhas: string[] = [];
    for (const iso of getCountries()) {
      const exemplo = getExampleNumber(iso, exemplos);
      if (!exemplo) continue;
      const r = fora(iso, exemplo.nationalNumber);
      if (!r.ok) falhas.push(`${iso}: ${r.motivo}`);
    }
    expect(falhas).toEqual([]);
  });
});
