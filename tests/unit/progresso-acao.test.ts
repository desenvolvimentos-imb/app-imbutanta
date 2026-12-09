// T013 (feature 017): marcar e desmarcar com um banco de mentira. Nunca afirma "concluído" sem o banco ter guardado.
import { describe, expect, it, vi } from "vitest";
import { alternarConclusaoNoBanco, type ClienteRpc } from "@/lib/progresso/alternar";
import { MSG_FALHA, MSG_INDISPONIVEL, mensagemDeErroConclusao } from "@/lib/progresso/erros";
import { lerFiltroConclusao } from "@/lib/progresso/filtro";
import { LIMIAR_TOTAIS } from "@/lib/progresso/limites";

const ID = "00000000-0000-0000-0000-00000000f002";
const banco = (resposta: { data?: unknown; error?: { message?: string; code?: string } | null }): ClienteRpc & { rpc: ReturnType<typeof vi.fn> } => ({
  rpc: vi.fn().mockResolvedValue({ data: resposta.data ?? null, error: resposta.error ?? null }),
});

describe("alternarConclusaoNoBanco", () => {
  it("marcar: chama a função do banco e devolve a data guardada", async () => {
    const c = banco({ data: "2026-12-10T15:00:00+00:00" });
    expect(await alternarConclusaoNoBanco(c, ID, "marcar")).toEqual({ ok: true, concluidoEm: "2026-12-10T15:00:00+00:00" });
    expect(c.rpc).toHaveBeenCalledWith("marcar_conclusao_estudo", { p_estudo: ID });
  });

  it("desmarcar: chama a função do banco e devolve sem data", async () => {
    const c = banco({});
    expect(await alternarConclusaoNoBanco(c, ID, "desmarcar")).toEqual({ ok: true, concluidoEm: null });
    expect(c.rpc).toHaveBeenCalledWith("desmarcar_conclusao_estudo", { p_estudo: ID });
  });

  it("erro do banco vira mensagem em português, sem texto técnico", async () => {
    const r = await alternarConclusaoNoBanco(banco({ error: { message: "estudo_indisponivel" } }), ID, "marcar");
    expect(r).toEqual({ ok: false, erro: MSG_INDISPONIVEL });
    const outro = await alternarConclusaoNoBanco(banco({ error: { message: "connection reset by peer", code: "XX000" } }), ID, "marcar");
    expect(outro).toEqual({ ok: false, erro: MSG_FALHA });
    expect(JSON.stringify(outro)).not.toMatch(/reset|XX000/);
  });

  it("falha de rede (exceção) nunca vira 'concluído'", async () => {
    const c: ClienteRpc = { rpc: () => Promise.reject(new Error("Failed to fetch")) };
    expect(await alternarConclusaoNoBanco(c, ID, "marcar")).toEqual({ ok: false, erro: MSG_FALHA });
  });

  it("marcar sem a data de volta não afirma que foi guardado", async () => {
    expect(await alternarConclusaoNoBanco(banco({ data: null }), ID, "marcar")).toEqual({ ok: false, erro: MSG_FALHA });
  });

  it("id mal formado ou ação inválida não chega ao banco", async () => {
    const c = banco({ data: "x" });
    expect(await alternarConclusaoNoBanco(c, "não-é-id", "marcar")).toEqual({ ok: false, erro: MSG_INDISPONIVEL });
    expect(await alternarConclusaoNoBanco(c, ID, "apagar")).toEqual({ ok: false, erro: MSG_FALHA });
    expect(c.rpc).not.toHaveBeenCalled();
  });
});

describe("erros e filtro", () => {
  it("id mal formado do banco (22P02) conta como estudo indisponível", () => {
    expect(mensagemDeErroConclusao({ code: "22P02", message: "invalid input syntax for type uuid" })).toBe(MSG_INDISPONIVEL);
  });

  it("o filtro de conclusão aceita só nao e sim; o resto é todos", () => {
    expect(lerFiltroConclusao("nao")).toBe("nao");
    expect(lerFiltroConclusao("sim")).toBe("sim");
    expect(lerFiltroConclusao(["sim", "nao"])).toBe("sim");
    expect(lerFiltroConclusao("qualquer")).toBe("todos");
    expect(lerFiltroConclusao(undefined)).toBe("todos");
  });

  it("o limiar dos totais é 5", () => {
    expect(LIMIAR_TOTAIS).toBe(5);
  });
});
