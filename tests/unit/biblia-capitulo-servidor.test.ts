import { describe, expect, it } from "vitest";
import { lerCapitulo } from "@/lib/biblia/capitulo-servidor";

const cap = { versao: "teste-a", revisao: "r1", livro: "livro-a", capitulo: 1, atribuicao: "Atrib fictícia", unidades: [{ numero: 1, texto: "TESTE um" }] };
const cliente = (r: { data: unknown; error: { message?: string } | null }) => {
  const chamadas: [string, Record<string, unknown>][] = [];
  return { chamadas, rpc: (n: string, a: Record<string, unknown>) => (chamadas.push([n, a]), Promise.resolve(r)) };
};

describe("lerCapitulo (T071)", () => {
  it("pede UM capítulo pela função privada, com os três parâmetros e nada mais", async () => {
    const c = cliente({ data: cap, error: null });
    const r = await lerCapitulo("teste-a", "livro-a", 1, c);
    expect(r).toEqual({ ok: true, capitulo: cap });
    expect(c.chamadas).toEqual([["biblia_ler_capitulo", { p_versao: "teste-a", p_livro: "livro-a", p_capitulo: 1 }]]);
  });
  it("traduz os erros de domínio e trata o resto como falha, sem eco de conteúdo", async () => {
    for (const e of ["nao_autenticado", "referencia_invalida", "versao_indisponivel"] as const) {
      expect(await lerCapitulo("v", "l", 1, cliente({ data: null, error: { message: e } }))).toEqual({ ok: false, erro: e });
    }
    expect(await lerCapitulo("v", "l", 1, cliente({ data: null, error: { message: "boom" } }))).toEqual({ ok: false, erro: "falha" });
    expect(await lerCapitulo("v", "l", 1, cliente({ data: { x: 1 }, error: null }))).toEqual({ ok: false, erro: "falha" });
    expect(await lerCapitulo("v", "l", 1, { rpc: () => Promise.reject(new Error("rede")) })).toEqual({ ok: false, erro: "falha" });
  });
});
