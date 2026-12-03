// T067 (RF-028 da 008): quando o banco falha, a página pública mostra uma mensagem amigável em português, com a opção
// de tentar de novo, e NUNCA expõe o erro técnico. A imagem responde 503 (falha nossa), diferente do 404 (não público).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const DETALHE = "connection refused: detalhe tecnico interno 10.0.0.7";
const ID = "3f2c9a52-7d1e-4c0b-9a5e-6b1d2c3e4f50";

const rpc = vi.fn();
vi.mock("@/lib/supabase/anonimo", () => ({ criarClienteAnonimo: () => ({ rpc }) }));

const publicas = () => import("@/lib/informativos/publicas");

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://supabase.invalido";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "chave-publica-de-teste";
  vi.spyOn(console, "error").mockImplementation(() => {});
  rpc.mockResolvedValue({ data: null, error: { message: DETALHE } });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("falha do banco nas leituras públicas", () => {
  it("a lista lança o erro seguro, sem o detalhe técnico", async () => {
    const { listarPublicos, ErroConsultaPublica } = await publicas();
    const erro = await listarPublicos(10).catch((e) => e);
    expect(erro).toBeInstanceOf(ErroConsultaPublica);
    expect(erro.message).toBe("Não foi possível carregar os informativos agora.");
    expect(erro.message).not.toContain("connection refused");
  });

  it("a leitura lança o erro seguro; id inválido devolve null sem consultar o banco", async () => {
    const { lerPublico, ErroConsultaPublica } = await publicas();
    expect(await lerPublico("abc")).toBeNull();
    expect(rpc).not.toHaveBeenCalled();
    const erro = await lerPublico(ID).catch((e) => e);
    expect(erro).toBeInstanceOf(ErroConsultaPublica);
    expect(erro.message).not.toContain(DETALHE);
  });

  it("a imagem lança o erro seguro quando a rede falha ou o servidor responde erro", async () => {
    const { lerImagemPublica, ErroConsultaPublica } = await publicas();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error(DETALHE)));
    await expect(lerImagemPublica(ID, "leitura")).rejects.toBeInstanceOf(ErroConsultaPublica);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(DETALHE, { status: 500 })));
    await expect(lerImagemPublica(ID, "leitura")).rejects.toBeInstanceOf(ErroConsultaPublica);
  });

  it("a imagem devolve null (e não erro) para o corpo nulo, e não consulta com id ou tamanho inválidos", async () => {
    const { lerImagemPublica } = await publicas();
    const buscar = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", buscar);
    expect(await lerImagemPublica(ID, "leitura")).toBeNull();
    buscar.mockClear();
    expect(await lerImagemPublica("abc", "leitura")).toBeNull();
    expect(await lerImagemPublica(ID, "original" as "leitura")).toBeNull();
    expect(buscar).not.toHaveBeenCalled();
  });
});

describe("rota da imagem pública", () => {
  const chamar = async (id: string, consulta = "") => {
    const { GET } = await import("@/app/informativos-publicos/[id]/imagem/route");
    return GET(new Request(`http://localhost/informativos-publicos/${id}/imagem${consulta}`), { params: Promise.resolve({ id }) });
  };

  it("falha do banco: 503 com no-store e sem detalhe técnico, diferente do 404", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error(DETALHE)));
    const resposta = await chamar(ID, "?t=leitura");
    expect(resposta.status).toBe(503);
    expect(resposta.headers.get("cache-control")).toBe("no-store");
    expect(await resposta.text()).not.toContain("connection refused");
  });

  it("não público: 404 com no-store; id ou tamanho inválidos: o mesmo 404, sem consultar", async () => {
    const buscar = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", buscar);
    const naoPublico = await chamar(ID, "?t=leitura");
    expect(naoPublico.status).toBe(404);
    expect(naoPublico.headers.get("cache-control")).toBe("no-store");
    const corpo = await naoPublico.text();
    buscar.mockClear();
    for (const [id, q] of [["abc", "?t=leitura"], [ID, "?t=original"]] as const) {
      const r = await chamar(id, q);
      expect(r.status).toBe(404);
      expect(await r.text()).toBe(corpo);
    }
    expect(buscar).not.toHaveBeenCalled();
  });
});

describe("tela de erro da página pública", () => {
  it("mostra a mensagem em português e 'Tentar de novo', sem o erro técnico", async () => {
    const { default: Erro } = await import("@/app/informativos-publicos/error");
    const html = renderToStaticMarkup(createElement(Erro, { error: new Error(DETALHE), retry: () => {} }));
    expect(html).toContain("Não foi possível carregar os informativos agora.");
    expect(html).toContain("Tentar de novo");
    expect(html).toContain('role="alert"');
    expect(html).not.toContain("connection refused");
    expect(html).not.toContain("10.0.0.7");
  });
});
