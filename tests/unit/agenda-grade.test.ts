import { describe, expect, it } from "vitest";
import { faixaDaGrade, mesAnterior, mesSeguinte, montarGrade, moverFoco } from "@/lib/agenda/grade";

describe("montarGrade", () => {
  it("tem 6 semanas de 7 dias, começando no domingo", () => {
    const g = montarGrade("2026-12", [], "2026-12-20");
    expect(g).toHaveLength(6);
    expect(g.every((s) => s.length === 7)).toBe(true);
    expect(g[0][0].data).toBe("2026-11-29"); // 1º de dezembro de 2026 é terça
    expect(g[0][0].foraDoMes).toBe(true);
    expect(g[0][2].data).toBe("2026-12-01");
    expect(g[0][2].foraDoMes).toBe(false);
  });
  it("fevereiro de 28 dias começando no domingo", () => {
    const g = montarGrade("2026-02", [], "2026-02-10"); // 1º/02/2026 é domingo
    expect(g[0][0].data).toBe("2026-02-01");
    expect(g.flat().filter((c) => !c.foraDoMes)).toHaveLength(28);
  });
  it("marca hoje, agrupa por dia e mostra +N", () => {
    const itens = [1, 2, 3, 4, 5].map((n) => ({ data: "2026-12-20", n }));
    const c = montarGrade("2026-12", itens, "2026-12-20").flat().find((x) => x.data === "2026-12-20")!;
    expect(c.hoje).toBe(true);
    expect(c.itens).toHaveLength(5);
    expect(c.visiveis).toHaveLength(3);
    expect(c.maisN).toBe(2);
  });
});

describe("moverFoco", () => {
  it("setas", () => {
    expect(moverFoco("2026-12-31", "ArrowRight")).toBe("2027-01-01");
    expect(moverFoco("2026-12-01", "ArrowLeft")).toBe("2026-11-30");
    expect(moverFoco("2026-12-10", "ArrowDown")).toBe("2026-12-17");
    expect(moverFoco("2026-12-10", "ArrowUp")).toBe("2026-12-03");
  });
  it("Home e End vão ao domingo e ao sábado da semana", () => {
    expect(moverFoco("2026-12-16", "Home")).toBe("2026-12-13");
    expect(moverFoco("2026-12-16", "End")).toBe("2026-12-19");
  });
  it("PageUp e PageDown mudam o mês sem passar do último dia", () => {
    expect(moverFoco("2026-03-31", "PageUp")).toBe("2026-02-28");
    expect(moverFoco("2026-12-15", "PageDown")).toBe("2027-01-15");
    expect(moverFoco("2027-01-15", "PageUp")).toBe("2026-12-15");
  });
  it("mês anterior e seguinte", () => {
    expect(mesAnterior("2027-01")).toBe("2026-12");
    expect(mesSeguinte("2026-12")).toBe("2027-01");
  });
  it("faixa da grade cobre 42 dias", () => {
    expect(faixaDaGrade("2026-12")).toEqual({ de: "2026-11-29", ate: "2027-01-09" });
  });
});
