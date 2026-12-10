import { describe, expect, it } from "vitest";
import { dividirDescricao, linkValido } from "@/lib/agenda/texto";

describe("dividirDescricao", () => {
  it("só endereços https viram link", () => {
    const p = dividirDescricao("Inscrição em https://exemplo.com/a?b=1, até sexta.");
    expect(p).toEqual([
      { tipo: "texto", valor: "Inscrição em " },
      { tipo: "link", valor: "https://exemplo.com/a?b=1" },
      { tipo: "texto", valor: ", até sexta." },
    ]);
  });
  it("não cria link para http, javascript, data nem endereço sem protocolo", () => {
    for (const t of ["http://x.com", "javascript:alert(1)", "data:text/html,<b>", "www.exemplo.com"]) {
      expect(dividirDescricao(t).every((x) => x.tipo === "texto")).toBe(true);
    }
  });
  it("marcação aparece como texto (o React escapa)", () => {
    const p = dividirDescricao('<script>alert(1)</script> <img src=x onerror=alert(1)>');
    expect(p.every((x) => x.tipo === "texto")).toBe(true);
    expect(p.map((x) => x.valor).join("")).toContain("<script>");
  });
  it("não deixa marcação dentro do link", () => {
    const p = dividirDescricao('https://x.com/a"onmouseover="alert(1)');
    expect(p[0]).toEqual({ tipo: "link", valor: "https://x.com/a" });
  });
  it("preserva todo o texto original", () => {
    const t = "a https://x.com b (https://y.com/z). fim";
    expect(dividirDescricao(t).map((x) => x.valor).join("")).toBe(t);
  });
  it("texto vazio", () => expect(dividirDescricao("")).toEqual([]));
});

describe("linkValido", () => {
  it("aceita só https", () => {
    expect(linkValido("https://exemplo.com")).toBe(true);
    expect(linkValido("http://exemplo.com")).toBe(false);
    expect(linkValido("javascript:alert(1)")).toBe(false);
    expect(linkValido("https://")).toBe(false);
    expect(linkValido("https://a b.com")).toBe(false);
  });
});
