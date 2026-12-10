// Regras puras das listas de pessoas (022): busca, filtro e "Mostrar mais". Valem para TODAS as pessoas, não só as exibidas.
import { describe, expect, it } from "vitest";
import { buscar, filtrar, paginar, PASSO_FILA, PASSO_TABELA, semAcento } from "@/lib/pessoas/lista";

const pessoas = [
  { id: "1", nome: "José Álvares", papel: "lider" },
  { id: "2", nome: "Maria Souza", papel: "participante" },
  { id: "3", nome: "ana jose", papel: "participante" },
];

describe("semAcento", () => {
  it("tira acento e maiúscula", () => {
    expect(semAcento("José ÁLVARES")).toBe("jose alvares");
  });
});

describe("buscar", () => {
  it("acha por parte do nome, sem acento nem maiúscula", () => {
    expect(buscar(pessoas, "JOSE").map((p) => p.id)).toEqual(["1", "3"]);
  });
  it("busca vazia ou só com espaços devolve todos", () => {
    expect(buscar(pessoas, "   ")).toHaveLength(3);
  });
  it("sem correspondência devolve lista vazia", () => {
    expect(buscar(pessoas, "zzz")).toEqual([]);
  });
});

describe("filtrar", () => {
  it("mantém só quem atende ao critério", () => {
    expect(filtrar(pessoas, (p) => p.papel === "lider").map((p) => p.id)).toEqual(["1"]);
  });
  it("sem critério devolve todos", () => {
    expect(filtrar(pessoas, null)).toHaveLength(3);
  });
});

describe("paginar", () => {
  const muitas = Array.from({ length: 45 }, (_, i) => ({ id: String(i) }));
  it("mostra só a quantidade pedida e diz quantas faltam", () => {
    const r = paginar(muitas, 20);
    expect(r.visiveis).toHaveLength(20);
    expect(r.restantes).toBe(25);
  });
  it("não passa do total", () => {
    const r = paginar(muitas, 60);
    expect(r.visiveis).toHaveLength(45);
    expect(r.restantes).toBe(0);
  });
  it("os passos iniciais são 20 (tabela) e 10 (fila)", () => {
    expect(PASSO_TABELA).toBe(20);
    expect(PASSO_FILA).toBe(10);
  });
});
