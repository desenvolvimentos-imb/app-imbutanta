import { describe, expect, it } from "vitest";
import { criarCatalogo, livroPorId, nomeDoLivro } from "@/lib/biblia/catalogo";
import { ESTRUTURA_TESTE_A, ESTRUTURA_TESTE_B, CATALOGO_TESTE as C } from "../fixtures/biblia";

describe("catálogo (resolução de capítulo e numeração distinta)", () => {
  it("resolve capítulos e números por versão", () => {
    expect(C.versoes).toEqual(["teste-a", "teste-b"]);
    expect(C.numeros("teste-a", "joao", 3)).toHaveLength(21);
    expect(C.numeros("teste-b", "joao", 3)).not.toContain(16);
    expect(C.numeros("teste-b", "salmos", 23)).toBeUndefined();
    expect(C.capitulos("teste-a", "joao")).toEqual([1, 3]);
    expect(C.capitulos("teste-a", "livro-que-nao-existe")).toEqual([]);
  });

  it("existeEmAlguma: capítulo, versículo e intervalo parcial", () => {
    expect(C.existeEmAlguma("joao", 3)).toBe(true);
    expect(C.existeEmAlguma("joao", 99)).toBe(false);
    expect(C.existeEmAlguma("joao", 3, 16)).toBe(true); // só em A
    expect(C.existeEmAlguma("joao", 3, 21)).toBe(true); // só em A
    expect(C.existeEmAlguma("joao", 3, 22)).toBe(false);
    expect(C.existeEmAlguma("joao", 3, 20, 60)).toBe(true);
    expect(C.existeEmAlguma("daniel", 1)).toBe(false);
    expect(C.livroExiste("joao")).toBe(true);
    expect(C.livroExiste("daniel")).toBe(false);
  });

  it("catálogo vazio não reconhece nada (publicação ainda bloqueada)", () => {
    const vazio = criarCatalogo([]);
    expect(vazio.versoes).toEqual([]);
    expect(vazio.existeEmAlguma("joao", 3)).toBe(false);
  });

  it("não presume continuidade nem quantidades iguais entre versões", () => {
    expect(ESTRUTURA_TESTE_A.livros.find((l) => l.livro === "mateus")!.capitulos[0].numeros).toHaveLength(48);
    expect(ESTRUTURA_TESTE_B.livros.find((l) => l.livro === "mateus")!.capitulos[0].numeros).toHaveLength(47);
  });

  it("nomes dos livros", () => {
    expect(nomeDoLivro("joao")).toBe("João");
    expect(nomeDoLivro("1-corintios")).toBe("1 Coríntios");
    expect(livroPorId("job")?.nome).toBe("Jó");
    expect(nomeDoLivro("desconhecido")).toBe("desconhecido");
  });
});
