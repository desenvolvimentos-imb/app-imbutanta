// Feature 014, T015: os textos são em português simples e o limite vem por parâmetro.
import { describe, expect, it } from "vitest";
import { lerAviso, mensagemLimite, MSG_FALHA, MSG_FORMATO, MSG_SENHA_INCORRETA, textoDoAviso } from "@/lib/meus-dados/mensagens-erro";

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
    expect(lerAviso({ aviso: "falha" })).toEqual({ tipo: "falha" });
    expect(lerAviso({ aviso: "formato" })).toEqual({ tipo: "formato" });
    expect(lerAviso({ aviso: "limite", limite: "5", ate: "2026-12-08T18:40:00+00:00" })).toEqual({ tipo: "limite", limite: 5, ate: "2026-12-08T18:40:00+00:00" });
    expect(lerAviso({ aviso: "limite", limite: "x", ate: "2026-12-08T18:40:00+00:00" })).toBeNull();
    expect(lerAviso({ aviso: "limite", limite: "5", ate: "<script>" })).toBeNull();
    expect(lerAviso({ aviso: "<script>alert(1)</script>" })).toBeNull();
    expect(lerAviso({})).toBeNull();
  });

  it("textoDoAviso devolve o texto certo", () => {
    expect(textoDoAviso({ tipo: "falha" })).toBe(MSG_FALHA);
    expect(textoDoAviso({ tipo: "formato" })).toBe(MSG_FORMATO);
  });
});
