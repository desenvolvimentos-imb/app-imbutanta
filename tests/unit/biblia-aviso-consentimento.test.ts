import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AvisoConsentimento } from "@/components/biblia/AvisoConsentimento";

const html = (extra: Record<string, unknown> = {}) => renderToStaticMarkup(createElement(AvisoConsentimento, { aoAceitar: () => {}, aoRecusar: () => {}, ...extra }));

describe("AvisoConsentimento (T064)", () => {
  it("mostra a finalidade antes dos botões e liga ao Meus dados", () => {
    const h = html();
    expect(h.indexOf("dado pessoal sens")).toBeGreaterThan(-1);
    expect(h.indexOf("dado pessoal sens")).toBeLessThan(h.indexOf("Aceitar"));
    expect(h).toContain('href="/meus-dados"');
  });
  it("sem caixa pré-marcada; dois botões com a mesma aparência", () => {
    const h = html();
    expect(h).not.toMatch(/type="checkbox"|checked/);
    const botoes = [...h.matchAll(/<button[^>]*class="([^"]*)"/g)].map((m) => m[1]);
    expect(botoes).toHaveLength(2);
    expect(botoes[0]).toBe(botoes[1]);
    expect(h).toContain("Agora não");
  });
  it("ocupado desativa os dois botões", () => {
    expect((html({ ocupado: true }).match(/disabled=""/g) ?? []).length).toBe(2);
  });
});
