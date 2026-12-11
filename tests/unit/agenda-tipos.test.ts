import { describe, expect, it } from "vitest";
import { DADOS_DO_TIPO, EMOJIS, REACOES, TIPOS_DE_EVENTO } from "@/lib/agenda/tipos";

describe("tipos da agenda", () => {
  it("todo tipo tem símbolo e texto (nunca só cor)", () => {
    for (const t of TIPOS_DE_EVENTO) {
      expect(DADOS_DO_TIPO[t].rotulo.length).toBeGreaterThan(0);
      expect(DADOS_DO_TIPO[t].simbolo.length).toBeGreaterThan(0);
    }
    expect(new Set(TIPOS_DE_EVENTO.map((t) => DADOS_DO_TIPO[t].simbolo)).size).toBe(TIPOS_DE_EVENTO.length);
  });
  it("são cinco reações, cada uma com emoji e nome em texto", () => {
    expect(EMOJIS).toHaveLength(5);
    for (const e of EMOJIS) {
      expect(REACOES[e].emoji).toBeTruthy();
      expect(REACOES[e].nome).toBeTruthy();
      expect(REACOES[e].leitor).toBeTruthy();
    }
    expect(new Set(EMOJIS.map((e) => REACOES[e].nome)).size).toBe(5);
  });
});
