import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock("@/app/actions/biblia-consentimento", () => ({ aceitarConsentimentoBiblia: async () => ({ ok: true }), recusarConsentimentoBiblia: async () => ({ ok: true }) }));
vi.mock("@/app/actions/biblia-sincronizacao", () => ({ lerEstadoDaBiblia: async () => ({ data: null, error: null }), aplicarOperacoesDaBiblia: async () => ({ data: null, error: null }) }));

import { PersistenciaDaLeitura } from "@/components/biblia/PersistenciaDaLeitura";
import { PERSISTENCIA_PESSOAL_LIBERADA } from "@/lib/biblia/configuracao";

const html = (p: Partial<Parameters<typeof PersistenciaDaLeitura>[0]>) =>
  renderToStaticMarkup(createElement(PersistenciaDaLeitura, { pessoaId: "p1", liberada: false, decisao: "pendente", posicao: null, ...p }));

describe("PersistenciaDaLeitura (T022/T064)", () => {
  it("a trava de código está ligada (o aceite continua obrigatório)", () => {
    expect(PERSISTENCIA_PESSOAL_LIBERADA).toBe(true);
  });
  it("trava desligada (só em teste): não mostra aviso nem nada, qualquer que seja a decisão", () => {
    for (const decisao of ["pendente", "aceito", "outra"] as const) expect(html({ decisao, liberada: false })).toBe("");
  });
  it("liberada e sem decisão: mostra o aviso antes de qualquer gravação", () => {
    const h = html({ liberada: true });
    expect(h).toContain("Aceitar");
    expect(h).toContain("Agora não");
  });
  it("liberada com decisão aceita ou recusada: nada na tela", () => {
    expect(html({ liberada: true, decisao: "aceito" })).toBe("");
    expect(html({ liberada: true, decisao: "outra" })).toBe("");
  });
});
