import { describe, expect, it } from "vitest";
import { devoMostrarConvite } from "@/lib/notificacoes/convite";

const agora = new Date("2026-12-09T12:00:00Z");
const diasAtras = (n: number) => new Date(agora.getTime() - n * 86_400_000).toISOString();
const base = { temAparelho: false, recusado: false, dispensadoEm: null as string | null };

describe("devoMostrarConvite", () => {
  it("mostra para quem nunca dispensou e não tem aparelho", () => {
    expect(devoMostrarConvite(base, agora)).toBe(true);
  });
  it("não mostra para quem já tem aparelho ativado", () => {
    expect(devoMostrarConvite({ ...base, temAparelho: true }, agora)).toBe(false);
  });
  it("não mostra para quem escolheu 'Não quero', mesmo depois de muito tempo", () => {
    expect(devoMostrarConvite({ ...base, recusado: true }, agora)).toBe(false);
    expect(devoMostrarConvite({ ...base, recusado: true, dispensadoEm: diasAtras(400) }, agora)).toBe(false);
  });
  it("depois de 'Agora não' volta no máximo uma vez por mês (30 dias)", () => {
    expect(devoMostrarConvite({ ...base, dispensadoEm: diasAtras(1) }, agora)).toBe(false);
    expect(devoMostrarConvite({ ...base, dispensadoEm: diasAtras(29) }, agora)).toBe(false);
    expect(devoMostrarConvite({ ...base, dispensadoEm: diasAtras(30) }, agora)).toBe(true);
    expect(devoMostrarConvite({ ...base, dispensadoEm: diasAtras(90) }, agora)).toBe(true);
  });
  it("data ilegível ou no futuro não faz o convite voltar antes da hora", () => {
    expect(devoMostrarConvite({ ...base, dispensadoEm: "não é data" }, agora)).toBe(false);
    expect(devoMostrarConvite({ ...base, dispensadoEm: diasAtras(-3) }, agora)).toBe(false);
  });
});
