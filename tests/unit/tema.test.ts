// Tema claro/escuro (028): regras puras e o script em linha do <head>, executado de verdade em `node:vm` com `localStorage`
// e `matchMedia` simulados (inclusive um `localStorage` que lança erro). Contrato: specs/028-…/contracts/tema.md.
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { CHAVE_DO_TEMA, ESCOLHAS, lerEscolha, resolver } from "@/lib/tema/escolha";
import { SCRIPT_DO_TEMA } from "@/lib/tema/script";

describe("lerEscolha", () => {
  it.each([
    ["claro", "claro"],
    ["escuro", "escuro"],
    ["automatico", "automatico"],
    [null, "claro"],
    [undefined, "claro"],
    ["", "claro"],
    ["ESCURO", "claro"],
    ["roxo", "claro"],
    [42, "claro"],
  ])("%j vira %s", (valor, esperado) => {
    expect(lerEscolha(valor)).toBe(esperado);
  });
});

describe("resolver", () => {
  it("claro e escuro ignoram o aparelho", () => {
    expect(resolver("claro", true)).toBe("claro");
    expect(resolver("escuro", false)).toBe("escuro");
  });
  it("automático segue o aparelho", () => {
    expect(resolver("automatico", true)).toBe("escuro");
    expect(resolver("automatico", false)).toBe("claro");
  });
});

it("oferece as três escolhas, na ordem do contrato", () => {
  expect(ESCOLHAS.map((e) => e.valor)).toEqual(["claro", "escuro", "automatico"]);
});

type Ambiente = { guardado?: string | null; localStorageQuebrado?: boolean; aparelhoEscuro?: boolean; semMatchMedia?: boolean };

/** Executa o script do <head> e devolve o `data-tema` que ele gravou no <html> simulado. */
function rodar({ guardado = null, localStorageQuebrado = false, aparelhoEscuro = false, semMatchMedia = false }: Ambiente): string | null {
  let tema: string | null = null;
  const contexto: Record<string, unknown> = {
    document: { documentElement: { setAttribute: (n: string, v: string) => { if (n === "data-tema") tema = v; } } },
    localStorage: {
      getItem: (chave: string) => {
        if (localStorageQuebrado) throw new Error("bloqueado");
        return chave === CHAVE_DO_TEMA ? guardado : null;
      },
    },
  };
  if (!semMatchMedia) contexto.matchMedia = () => ({ matches: aparelhoEscuro });
  vm.runInNewContext(SCRIPT_DO_TEMA, contexto);
  return tema;
}

describe("script em linha do <head>", () => {
  it("sem escolha guardada é Claro, mesmo com o aparelho escuro", () => {
    expect(rodar({ guardado: null, aparelhoEscuro: true })).toBe("claro");
  });
  it("escolha Escuro vale já no primeiro quadro", () => {
    expect(rodar({ guardado: "escuro" })).toBe("escuro");
  });
  it("Automático segue o aparelho", () => {
    expect(rodar({ guardado: "automatico", aparelhoEscuro: true })).toBe("escuro");
    expect(rodar({ guardado: "automatico", aparelhoEscuro: false })).toBe("claro");
  });
  it("valor guardado inválido volta a Claro", () => {
    expect(rodar({ guardado: "roxo", aparelhoEscuro: true })).toBe("claro");
  });
  it("localStorage que lança erro não quebra: Claro", () => {
    expect(rodar({ localStorageQuebrado: true, aparelhoEscuro: true })).toBe("claro");
  });
  it("Automático sem matchMedia cai em Claro", () => {
    expect(rodar({ guardado: "automatico", semMatchMedia: true })).toBe("claro");
  });
  it("usa a mesma chave de armazenamento do seletor", () => {
    expect(SCRIPT_DO_TEMA).toContain(CHAVE_DO_TEMA);
  });
});
