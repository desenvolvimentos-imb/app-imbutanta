import { describe, expect, it } from "vitest";
import { condicaoDoCursor, decodificarCursor, proximoCursor, TAMANHO_DA_PAGINA } from "@/lib/notificacoes/cursor";

const ID = "00000000-0000-0000-0000-0000000aa001";
const QUANDO = "2026-12-09T12:34:56.123456+00:00";

describe("cursor da lista de notificações", () => {
  it("ida e volta: o cursor devolve o mesmo instante e o mesmo id", () => {
    const c = proximoCursor({ criado_em: QUANDO, id: ID });
    expect(decodificarCursor(c)).toEqual({ criado_em: QUANDO, id: ID });
  });

  it("o texto do cursor é seguro para ir na URL", () => {
    expect(proximoCursor({ criado_em: QUANDO, id: ID })).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("cursor vazio, estragado ou com valores fora do formato é recusado (nunca vira filtro)", () => {
    expect(decodificarCursor(undefined)).toBeNull();
    expect(decodificarCursor("")).toBeNull();
    expect(decodificarCursor("%%%")).toBeNull();
    expect(decodificarCursor(Buffer.from("não é json").toString("base64url"))).toBeNull();
    const malicioso = Buffer.from(JSON.stringify({ criado_em: "x),id.neq.1,(a.eq.b", id: ID })).toString("base64url");
    expect(decodificarCursor(malicioso)).toBeNull();
    const idRuim = Buffer.from(JSON.stringify({ criado_em: QUANDO, id: "1) or (1=1" })).toString("base64url");
    expect(decodificarCursor(idRuim)).toBeNull();
  });

  it("a condição pega os mais antigos que o cursor e, no mesmo instante, os de id menor", () => {
    expect(condicaoDoCursor({ criado_em: QUANDO, id: ID })).toBe(`criado_em.lt.${QUANDO},and(criado_em.eq.${QUANDO},id.lt.${ID})`);
  });

  it("a página tem 20 notificações", () => {
    expect(TAMANHO_DA_PAGINA).toBe(20);
  });
});
