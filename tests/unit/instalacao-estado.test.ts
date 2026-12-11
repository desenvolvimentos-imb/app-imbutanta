import { describe, expect, it } from "vitest";
import { devoMostrarConvite } from "@/lib/instalacao/convite";
import { CHAVE_ESTADO, ESTADO_VAZIO, gravarEstado, interpretarEstado, lerEstado } from "@/lib/instalacao/estado";

function armazemFalso(inicial: Record<string, string> = {}) {
  const dados = { ...inicial };
  return { getItem: (k: string) => dados[k] ?? null, setItem: (k: string, v: string) => void (dados[k] = v), dados };
}
const AGORA = new Date("2026-12-11T12:00:00Z");
const dias = (n: number) => new Date(AGORA.getTime() - n * 86_400_000).toISOString();
const entrada = (estado: Partial<typeof ESTADO_VAZIO> = {}, extra: { aparelho?: "celular" | "tablet" | "computador"; emTelaCheia?: boolean } = {}) => ({
  aparelho: extra.aparelho ?? "celular",
  emTelaCheia: extra.emTelaCheia ?? false,
  estado: { ...ESTADO_VAZIO, ...estado },
});

describe("estado no aparelho", () => {
  it("sem nada guardado, valor ilegível ou do tipo errado: estado vazio", () => {
    expect(lerEstado(armazemFalso())).toEqual(ESTADO_VAZIO);
    expect(interpretarEstado("{não é json")).toEqual(ESTADO_VAZIO);
    expect(interpretarEstado(JSON.stringify({ naoQuero: "sim", dispensadoEm: 3 }))).toEqual(ESTADO_VAZIO);
    expect(lerEstado(null)).toEqual(ESTADO_VAZIO);
  });
  it("grava juntando ao que já havia", () => {
    const a = armazemFalso();
    gravarEstado({ naoQuero: true }, a);
    const r = gravarEstado({ instalado: true }, a);
    expect(r).toMatchObject({ naoQuero: true, instalado: true });
    expect(JSON.parse(a.dados[CHAVE_ESTADO])).toMatchObject({ naoQuero: true, instalado: true });
  });
  it("sem armazenamento (modo privado) nunca dá erro", () => {
    const quebrado = { getItem: () => { throw new Error("bloqueado"); }, setItem: () => { throw new Error("bloqueado"); } };
    expect(lerEstado(quebrado)).toEqual(ESTADO_VAZIO);
    expect(() => gravarEstado({ naoQuero: true }, quebrado)).not.toThrow();
  });
});

describe("devoMostrarConvite", () => {
  it("celular e tablet no navegador: mostra", () => {
    expect(devoMostrarConvite(entrada(), AGORA)).toBe(true);
    expect(devoMostrarConvite(entrada({}, { aparelho: "tablet" }), AGORA)).toBe(true);
  });
  it("computador e app em tela cheia: nunca", () => {
    expect(devoMostrarConvite(entrada({}, { aparelho: "computador" }), AGORA)).toBe(false);
    expect(devoMostrarConvite(entrada({}, { emTelaCheia: true }), AGORA)).toBe(false);
  });
  it("dispensado: só volta depois de 30 dias", () => {
    expect(devoMostrarConvite(entrada({ dispensadoEm: dias(1) }), AGORA)).toBe(false);
    expect(devoMostrarConvite(entrada({ dispensadoEm: dias(29) }), AGORA)).toBe(false);
    expect(devoMostrarConvite(entrada({ dispensadoEm: dias(30) }), AGORA)).toBe(true);
  });
  it("não quero instalar ou instalado: nunca mais, qualquer que seja a data", () => {
    expect(devoMostrarConvite(entrada({ naoQuero: true, dispensadoEm: dias(400) }), AGORA)).toBe(false);
    expect(devoMostrarConvite(entrada({ instalado: true, dispensadoEm: dias(400) }), AGORA)).toBe(false);
  });
  it("data ilegível ou no futuro: não incomoda", () => {
    expect(devoMostrarConvite(entrada({ dispensadoEm: "ontem" }), AGORA)).toBe(false);
    expect(devoMostrarConvite(entrada({ dispensadoEm: dias(-3) }), AGORA)).toBe(false);
  });
});
