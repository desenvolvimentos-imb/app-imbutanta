import { describe, expect, it } from "vitest";
import { AVISO_DE_FINALIDADE as A } from "@/lib/biblia/aviso";
import { LIVROS } from "@/lib/biblia/catalogo";
import { criarCatalogo } from "@/lib/biblia/catalogo";
import { detectarReferencias } from "@/lib/biblia/referencias";

describe("aviso de finalidade (B-02)", () => {
  const todo = [A.titulo, ...A.finalidade, A.quemVe, A.semAceitar, A.retirar].join(" ");

  it("diz a finalidade, quem vê, o que acontece sem aceitar e como retirar", () => {
    expect(todo).toMatch(/dado pessoal sens[ií]vel/);
    expect(todo).toMatch(/Só você vê/);
    expect(todo).toMatch(/sem aceitar/);
    expect(todo).toMatch(/Meus dados/);
  });

  it("botões equivalentes e sem consentimento presumido", () => {
    expect(A.aceitar).toBe("Aceitar");
    expect(A.recusar).toBe("Agora não");
  });

  it("não contém referência nem citação bíblica", () => {
    // Catálogo com TODOS os livros e capítulos 1–150: se o texto tivesse "Livro N", seria reconhecido.
    const numeros = Array.from({ length: 200 }, (_, i) => i + 1);
    const cat = criarCatalogo([{ versao: "teste-x", livros: LIVROS.map((l) => ({ livro: l.id, capitulos: numeros.map((c) => ({ capitulo: c, numeros })) })) }]);
    expect(detectarReferencias(todo, cat)).toEqual([]);
  });
});
