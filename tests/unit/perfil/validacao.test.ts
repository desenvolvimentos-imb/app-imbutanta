import { describe, expect, it } from "vitest";
import { validarConfirmacaoIdade, validarSexo } from "@/lib/perfil/validacao";

describe("validarSexo", () => {
  it("aceita masculino e feminino", () => {
    expect(validarSexo("masculino")).toEqual({ ok: true, valor: "masculino" });
    expect(validarSexo("feminino")).toEqual({ ok: true, valor: "feminino" });
  });
  it("recusa vazio e qualquer outro valor, com mensagem clara", () => {
    for (const v of ["", null, undefined, "outro", "M"]) {
      const r = validarSexo(v);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.mensagem).toMatch(/sexo/i);
    }
  });
});

describe("validarConfirmacaoIdade", () => {
  it("só aceita a caixa marcada", () => {
    expect(validarConfirmacaoIdade("on")).toEqual({ ok: true, valor: true });
    expect(validarConfirmacaoIdade("true")).toEqual({ ok: true, valor: true });
    for (const v of [null, undefined, "", "off", "false"]) {
      const r = validarConfirmacaoIdade(v);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.mensagem).toMatch(/18 anos/);
    }
  });
});
