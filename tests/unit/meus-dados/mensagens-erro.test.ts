// Feature 014, T015: os textos são em português simples e o limite vem por parâmetro.
import { describe, expect, it } from "vitest";
import { lerAlerta, mensagemLimite, MSG_FALHA, MSG_FORMATO, MSG_SENHA_INCORRETA, textoDoAlerta } from "@/lib/meus-dados/mensagens-erro";

describe("mensagens de Meus dados", () => {
  it("o limite usa o número e a hora recebidos (fuso de São Paulo)", () => {
    expect(mensagemLimite(5, "2026-12-08T18:40:00+00:00")).toBe("Você já baixou 5 cópias na última hora. Tente de novo às 15:40.");
    expect(mensagemLimite(3, "2026-12-08T18:40:00+00:00")).toContain("3 cópias");
  });

  it("nenhum texto mostra termo técnico", () => {
    const textos = [MSG_FALHA, MSG_FORMATO, MSG_SENHA_INCORRETA, mensagemLimite(5, "2026-12-08T18:40:00+00:00")];
    for (const t of textos) expect(t).not.toMatch(/erro \d|exception|rpc|sql|jwt|null|undefined|supabase/i);
  });

  it("lerAviso só aceita valores conhecidos", () => {
    expect(lerAlerta({ alerta: "falha" })).toEqual({ tipo: "falha" });
    expect(lerAlerta({ alerta: "formato" })).toEqual({ tipo: "formato" });
    expect(lerAlerta({ alerta: "limite", limite: "5", ate: "2026-12-08T18:40:00+00:00" })).toEqual({ tipo: "limite", limite: 5, ate: "2026-12-08T18:40:00+00:00" });
    expect(lerAlerta({ alerta: "limite", limite: "x", ate: "2026-12-08T18:40:00+00:00" })).toBeNull();
    expect(lerAlerta({ alerta: "limite", limite: "5", ate: "<script>" })).toBeNull();
    expect(lerAlerta({ alerta: "<script>alert(1)</script>" })).toBeNull();
    expect(lerAlerta({})).toBeNull();
  });

  it("textoDoAviso devolve o texto certo", () => {
    expect(textoDoAlerta({ tipo: "falha" })).toBe(MSG_FALHA);
    expect(textoDoAlerta({ tipo: "formato" })).toBe(MSG_FORMATO);
  });
});
