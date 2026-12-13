// Feature 015, T015: agrupar a lista de notificações por dia, no fuso de São Paulo.
import { describe, expect, it } from "vitest";
import { agruparPorDia, horaDoNotificacao } from "@/lib/notificacoes/agrupar-por-dia";

const agora = new Date("2026-12-10T15:00:00Z"); // 12h em São Paulo

describe("agruparPorDia", () => {
  it("usa Hoje, Ontem e a data por extenso", () => {
    const grupos = agruparPorDia(
      [
        { id: "a", criado_em: "2026-12-10T14:00:00Z" },
        { id: "b", criado_em: "2026-12-09T20:00:00Z" },
        { id: "c", criado_em: "2026-12-01T20:00:00Z" },
      ],
      agora,
    );
    expect(grupos.map((g) => g.rotulo)).toEqual(["Hoje", "Ontem", "terça-feira, 1 de dezembro"]);
    expect(grupos.map((g) => g.itens.map((i) => i.id))).toEqual([["a"], ["b"], ["c"]]);
  });

  it("junta notificações do mesmo dia e mantém a ordem recebida", () => {
    const grupos = agruparPorDia(
      [
        { id: "a", criado_em: "2026-12-10T14:00:00Z" },
        { id: "b", criado_em: "2026-12-10T12:00:00Z" },
      ],
      agora,
    );
    expect(grupos).toHaveLength(1);
    expect(grupos[0].itens.map((i) => i.id)).toEqual(["a", "b"]);
  });

  it("respeita a meia-noite de São Paulo (02:59Z ainda é o dia anterior; 03:00Z já é o dia novo)", () => {
    const grupos = agruparPorDia(
      [
        { id: "novo", criado_em: "2026-12-10T03:00:00Z" },
        { id: "antigo", criado_em: "2026-12-10T02:59:00Z" },
      ],
      agora,
    );
    expect(grupos.map((g) => g.rotulo)).toEqual(["Hoje", "Ontem"]);
  });

  it("sem notificações devolve lista vazia", () => {
    expect(agruparPorDia([], agora)).toEqual([]);
  });
});

describe("horaDoNotificacao", () => {
  it("mostra HH:MM em São Paulo", () => {
    expect(horaDoNotificacao("2026-12-10T14:05:00Z")).toBe("11:05");
  });
});
