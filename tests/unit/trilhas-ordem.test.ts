// T003 (feature 019): subir, descer, remover e adicionar passos SEM arrastar (RF-003). Funções puras: não alteram a lista recebida.
import { describe, expect, it } from "vitest";
import { adicionar, descer, remover, subir, type PassoEditavel } from "@/lib/trilhas/ordem";

const lista = ["a", "b", "c"];

describe("ordem dos passos", () => {
  it("sobe um item uma posição, sem alterar a lista original", () => {
    expect(subir(lista, 2)).toEqual(["a", "c", "b"]);
    expect(lista).toEqual(["a", "b", "c"]);
  });
  it("o primeiro não sobe e o último não desce", () => {
    expect(subir(lista, 0)).toEqual(lista);
    expect(descer(lista, 2)).toEqual(lista);
  });
  it("desce um item uma posição", () => {
    expect(descer(lista, 0)).toEqual(["b", "a", "c"]);
  });
  it("índices fora da lista não mudam nada", () => {
    expect(subir(lista, 9)).toEqual(lista);
    expect(descer(lista, -1)).toEqual(lista);
    expect(remover(lista, 5)).toEqual(lista);
  });
  it("remove só o item indicado", () => {
    expect(remover(lista, 1)).toEqual(["a", "c"]);
  });
  it("adiciona no fim com observação vazia", () => {
    expect(adicionar([], "x")).toEqual([{ estudoId: "x", observacao: "" }]);
  });
  it("recusa o estudo repetido", () => {
    const base: PassoEditavel[] = [{ estudoId: "x", observacao: "ok" }];
    expect(adicionar(base, "x")).toEqual(base);
  });
  it("recusa o que passa do limite", () => {
    const base = Array.from({ length: 30 }, (_, i) => ({ estudoId: `e${i}`, observacao: "" }));
    expect(adicionar(base, "novo")).toHaveLength(30);
    expect(adicionar(base.slice(0, 2), "novo", 2)).toHaveLength(2);
  });
});
