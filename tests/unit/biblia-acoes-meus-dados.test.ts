import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock("@/app/actions/biblia-consentimento", () => ({ apagarDadosDaBiblia: async () => ({ ok: true }), retirarConsentimentoBiblia: async () => ({ ok: true }) }));

import { AcoesBibliaMeusDados } from "@/components/biblia/AcoesBibliaMeusDados";

const html = (aceito: boolean, temDados: boolean) => renderToStaticMarkup(createElement(AcoesBibliaMeusDados, { aceito, temDados }));

describe("AcoesBibliaMeusDados (T052/T067)", () => {
  it("sem aceite e sem dados não mostra nada", () => {
    expect(html(false, false)).toBe("");
  });
  it("com aceite oferece retirar; com dados oferece apagar", () => {
    const h = html(true, true);
    expect(h).toContain("Retirar meu consentimento");
    expect(h).toContain("Apagar o que a Bíblia guardou");
  });
  it("depois de retirar (sem aceite) ainda é possível apagar o que ficou", () => {
    const h = html(false, true);
    expect(h).not.toContain("Retirar meu consentimento");
    expect(h).toContain("Apagar o que a Bíblia guardou");
  });
  it("apagar só pede confirmação depois do clique (nunca aberto por padrão)", () => {
    expect(html(true, true)).not.toContain("Apagar definitivamente");
  });
});
