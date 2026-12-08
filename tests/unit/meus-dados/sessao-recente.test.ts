// Feature 014, T014: decide se a entrada é recente e por qual meio a pessoa confirma de novo.
import { describe, expect, it } from "vitest";
import { avaliarEntrada, ENTRADA_RECENTE_SEGUNDOS } from "@/lib/meus-dados/sessao-recente";

const AGORA = 1_800_000_000;

describe("avaliarEntrada", () => {
  it("sem amr: não é recente", () => {
    expect(avaliarEntrada(undefined, AGORA).recente).toBe(false);
    expect(avaliarEntrada([], AGORA).recente).toBe(false);
  });

  it("9 minutos é recente; 11 minutos não é", () => {
    expect(avaliarEntrada([{ method: "password", timestamp: AGORA - 9 * 60 }], AGORA).recente).toBe(true);
    expect(avaliarEntrada([{ method: "password", timestamp: AGORA - 11 * 60 }], AGORA).recente).toBe(false);
  });

  it("o limite é de 10 minutos", () => {
    expect(ENTRADA_RECENTE_SEGUNDOS).toBe(600);
    expect(avaliarEntrada([{ method: "password", timestamp: AGORA - 600 }], AGORA).recente).toBe(true);
    expect(avaliarEntrada([{ method: "password", timestamp: AGORA - 601 }], AGORA).recente).toBe(false);
  });

  it("com vários métodos, vale o mais novo", () => {
    const r = avaliarEntrada(
      [{ method: "password", timestamp: AGORA - 3600 }, { method: "oauth", timestamp: AGORA - 60 }],
      AGORA,
    );
    expect(r).toEqual({ recente: true, metodo: "oauth" });
  });

  it("o meio é senha para 'password' e Google (oauth) para o resto", () => {
    expect(avaliarEntrada([{ method: "password", timestamp: AGORA }], AGORA).metodo).toBe("password");
    expect(avaliarEntrada([{ method: "oauth", timestamp: AGORA }], AGORA).metodo).toBe("oauth");
    expect(avaliarEntrada([{ method: "magiclink", timestamp: AGORA }], AGORA).metodo).toBe("oauth");
  });

  it("ignora entradas sem carimbo numérico", () => {
    expect(avaliarEntrada([{ method: "password" }], AGORA).recente).toBe(false);
  });
});
