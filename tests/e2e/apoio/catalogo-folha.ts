import { criarCatalogo, type EstruturaVersao } from "../../../src/lib/biblia/catalogo";

export * from "../../../src/lib/biblia/publicado";

const ficticia: EstruturaVersao = {
  versao: "folha-ficticia",
  livros: [{ livro: "joao", capitulos: [{ capitulo: 3, numeros: [16] }] }],
};

export function catalogoPublicado() {
  return criarCatalogo(process.env.FOLHA_CATALOGO_E2E === "publicado" ? [ficticia] : []);
}
