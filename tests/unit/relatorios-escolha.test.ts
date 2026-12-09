import { describe, expect, it } from "vitest";
import { CHAVE_ESCOLHA, gravarEscolha, lerEscolha, validarEscolha } from "@/lib/relatorios/escolha";

const permitidos = ["ministerio-a", "ministerio-b"];

describe("escolha lembrada no aparelho", () => {
  it("devolve a escolha guardada se ainda é permitida", () => {
    expect(validarEscolha({ escopo: "ministerio-b", periodo: "mes-passado", de: "", ate: "" }, permitidos)).toEqual({ escopo: "ministerio-b", periodo: "mes-passado", de: "", ate: "" });
  });
  it("liderança perdida (escopo que não é mais permitido): volta ao padrão", () => {
    expect(validarEscolha({ escopo: "ministerio-z", periodo: "mes-passado", de: "", ate: "" }, permitidos)).toEqual({ escopo: "ministerio-a", periodo: "este-mes", de: "", ate: "" });
  });
  it("'todos' só vale para quem pode ver 'todos'", () => {
    expect(validarEscolha({ escopo: "todos", periodo: "este-mes", de: "", ate: "" }, permitidos).escopo).toBe("ministerio-a");
    expect(validarEscolha({ escopo: "todos", periodo: "este-mes", de: "", ate: "" }, ["todos", ...permitidos]).escopo).toBe("todos");
  });
  it("texto corrompido ou período desconhecido: padrão", () => {
    expect(validarEscolha("lixo", permitidos).periodo).toBe("este-mes");
    expect(validarEscolha({ escopo: "ministerio-a", periodo: "ontem", de: "", ate: "" }, permitidos).periodo).toBe("este-mes");
    expect(lerEscolha(permitidos, { getItem: () => "{não é json" }).escopo).toBe("ministerio-a");
  });
  it("personalizado precisa de datas válidas", () => {
    expect(validarEscolha({ escopo: "ministerio-a", periodo: "personalizado", de: "2026-01-01", ate: "2028-01-01" }, permitidos).periodo).toBe("este-mes");
    expect(validarEscolha({ escopo: "ministerio-a", periodo: "personalizado", de: "2026-01-01", ate: "2026-03-01" }, permitidos).periodo).toBe("personalizado");
  });
  it("grava e lê pelo armazenamento do aparelho", () => {
    const guardado: Record<string, string> = {};
    gravarEscolha({ escopo: "ministerio-b", periodo: "ultimos-3-meses", de: "", ate: "" }, { setItem: (k, v) => void (guardado[k] = v) });
    expect(Object.keys(guardado)).toEqual([CHAVE_ESCOLHA]);
    expect(lerEscolha(permitidos, { getItem: (k) => guardado[k] ?? null }).periodo).toBe("ultimos-3-meses");
  });
  it("armazenamento bloqueado não derruba a tela", () => {
    expect(() => gravarEscolha({ escopo: "a", periodo: "este-mes", de: "", ate: "" }, { setItem: () => { throw new Error("bloqueado"); } })).not.toThrow();
    expect(lerEscolha(permitidos, { getItem: () => { throw new Error("bloqueado"); } }).escopo).toBe("ministerio-a");
  });
});
