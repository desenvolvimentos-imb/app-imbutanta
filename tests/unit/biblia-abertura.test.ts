import { describe, expect, it } from "vitest";
import { criarCatalogo } from "@/lib/biblia/catalogo";
import { escolherAbertura } from "@/lib/biblia/abertura";

const catalogo = criarCatalogo([
  { versao: "teste-a", livros: [{ livro: "rute", capitulos: [{ capitulo: 1, numeros: [1] }] }, { livro: "joao", capitulos: [{ capitulo: 1, numeros: [1, 2] }, { capitulo: 2, numeros: [1] }] }] },
  { versao: "teste-b", livros: [{ livro: "joao", capitulos: [{ capitulo: 1, numeros: [1] }] }] },
]);
const versoes = [{ id: "teste-a" }, { id: "teste-b" }];
const base = { catalogo, versoes, padraoDoApp: "teste-a" };

describe("escolherAbertura (T022/T049)", () => {
  it("sem nada abre o início da versão padrão do app e não retoma", () => {
    expect(escolherAbertura(base)).toEqual({ versao: "teste-a", livro: "rute", capitulo: 1, origem: "padrao" });
  });
  it("endereço explícito vence posição e preferência", () => {
    const r = escolherAbertura({ ...base, alvo: { versao: "teste-b", livro: "joao", capitulo: 1, versiculo: 1 }, posicao: { versao: "teste-a", livro: "joao", capitulo: 2 }, preferencia: "teste-a" });
    expect(r).toEqual({ versao: "teste-b", livro: "joao", capitulo: 1, versiculo: 1, origem: "endereco" });
  });
  it("posição guardada: a versão da posição prevalece sobre a preferência", () => {
    expect(escolherAbertura({ ...base, posicao: { versao: "teste-b", livro: "joao", capitulo: 1 }, preferencia: "teste-a" })).toMatchObject({ versao: "teste-b", origem: "posicao" });
  });
  it("sem posição usa a preferência; preferência de versão não publicada cai no padrão", () => {
    expect(escolherAbertura({ ...base, preferencia: "teste-b" })).toMatchObject({ versao: "teste-b", livro: "joao", capitulo: 1, origem: "preferencia" });
    expect(escolherAbertura({ ...base, preferencia: "inexistente" })).toMatchObject({ versao: "teste-a", origem: "padrao" });
  });
  it("posição que não existe mais na versão é ignorada", () => {
    expect(escolherAbertura({ ...base, posicao: { versao: "teste-b", livro: "joao", capitulo: 9 } })).toMatchObject({ origem: "padrao" });
  });
  it("referência sem versão usa a escolha da pessoa se o trecho existir, senão outra versão que o tenha", () => {
    expect(escolherAbertura({ ...base, alvo: { livro: "joao", capitulo: 2 }, preferencia: "teste-b" })).toMatchObject({ versao: "teste-a", capitulo: 2, origem: "endereco" });
  });
  it("sem versão publicada ou alvo inexistente na versão pedida: nada a abrir no endereço", () => {
    expect(escolherAbertura({ catalogo, versoes: [] })).toBeNull();
    expect(escolherAbertura({ ...base, alvo: { versao: "teste-b", livro: "rute", capitulo: 1 } })).toMatchObject({ origem: "padrao" });
  });
});
