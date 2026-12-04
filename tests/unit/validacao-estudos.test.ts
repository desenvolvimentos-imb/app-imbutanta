// T013 (010): validação da FORMA do estudo (título, resumo, capa, blocos), o JSON de `salvar_estudo` e os filtros de tela.
import { describe, expect, it } from "vitest";
import {
  LIMITE_MAXIMO_GESTAO,
  LIMITE_MAXIMO_LISTA,
  MAX_BLOCOS,
  MAX_FOTOS,
  lerFiltrosDaGestao,
  lerFiltrosDaLista,
  lerLimite,
  montarJsonDoBanco,
  validarConteudoDoEstudo,
  validarEscopo,
} from "@/lib/estudos/validacao";

const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const texto = (n: number, t = "Um texto.") => ({ id: ID(n), tipo: "texto", texto: t });
const fotos = (n: number, quantas = 1) => ({
  id: ID(n),
  tipo: "fotos",
  fotos: Array.from({ length: quantas }, (_, i) => ({ imagemId: ID(1000 + n * 100 + i), descricao: "Uma foto", legenda: null })),
});
const base = { titulo: "Título", resumo: "Resumo", capa: null, blocos: [texto(1)] };

function erro(entrada: unknown): string {
  const r = validarConteudoDoEstudo(entrada);
  if (r.ok) throw new Error("era para recusar");
  return r.mensagem;
}

describe("validarConteudoDoEstudo: título e resumo", () => {
  it("aceita um estudo mínimo e apara os espaços", () => {
    const r = validarConteudoDoEstudo({ ...base, titulo: "  Título  ", resumo: "  Resumo  " });
    expect(r.ok && r.valor.titulo).toBe("Título");
    expect(r.ok && r.valor.resumo).toBe("Resumo");
  });
  it("recusa título ou resumo vazios, só com espaços ou longos demais, dizendo o campo", () => {
    expect(erro({ ...base, titulo: "   " })).toMatch(/título/i);
    expect(erro({ ...base, titulo: "a".repeat(121) })).toMatch(/título.*120/i);
    expect(erro({ ...base, resumo: "" })).toMatch(/resumo/i);
    expect(erro({ ...base, resumo: "a".repeat(301) })).toMatch(/resumo.*300/i);
    expect(validarConteudoDoEstudo({ ...base, titulo: "a".repeat(120), resumo: "b".repeat(300) }).ok).toBe(true);
  });
  it("o resumo é texto simples: as marcas aparecem como foram digitadas", () => {
    const r = validarConteudoDoEstudo({ ...base, resumo: "**não é negrito**" });
    expect(r.ok && r.valor.resumo).toBe("**não é negrito**");
  });
  it("rascunho sem blocos é aceito (só publicar exige um bloco, no banco)", () => {
    expect(validarConteudoDoEstudo({ ...base, blocos: [] }).ok).toBe(true);
  });
});

describe("validarConteudoDoEstudo: bloco de texto", () => {
  it("limpa o texto (script some) e recusa o bloco só com marcas, indicando QUAL bloco", () => {
    const r = validarConteudoDoEstudo({ ...base, blocos: [texto(1, "Olá <script>alert(1)</script>mundo")] });
    expect(r.ok && r.valor.blocos[0]).toMatchObject({ tipo: "texto", texto: "Olá mundo" });
    expect(erro({ ...base, blocos: [texto(1), texto(2, "   ")] })).toMatch(/Bloco 2/);
    expect(erro({ ...base, blocos: [texto(1, "## \n**  **\n-")] })).toMatch(/Bloco 1.*vazio/i);
    expect(erro({ ...base, blocos: [texto(1, "<script>alert(1)</script>")] })).toMatch(/vazio/i);
  });
  it("recusa texto acima de 10.000 caracteres e aceita 10.000", () => {
    expect(erro({ ...base, blocos: [texto(1, "a".repeat(10001))] })).toMatch(/10\.000/);
    expect(validarConteudoDoEstudo({ ...base, blocos: [texto(1, "a".repeat(10000))] }).ok).toBe(true);
  });
});

describe("validarConteudoDoEstudo: bloco de vídeo", () => {
  const video = (extra: object = {}) => ({ id: ID(2), tipo: "video", videoId: "dQw4w9WgXcQ", titulo: "Um vídeo", previaId: null, ...extra });
  it("aceita vídeo válido, com ou sem pré-visualização", () => {
    expect(validarConteudoDoEstudo({ ...base, blocos: [video()] }).ok).toBe(true);
    expect(validarConteudoDoEstudo({ ...base, blocos: [video({ previaId: ID(50) })] }).ok).toBe(true);
  });
  it("recusa identificador fora do formato, título vazio ou longo e pré-visualização inválida", () => {
    expect(erro({ ...base, blocos: [video({ videoId: "curto" })] })).toMatch(/YouTube/);
    expect(erro({ ...base, blocos: [video({ videoId: "dQw4w9WgXc!" })] })).toMatch(/YouTube/);
    expect(erro({ ...base, blocos: [video({ titulo: "  " })] })).toMatch(/título do vídeo/i);
    expect(erro({ ...base, blocos: [video({ titulo: "a".repeat(101) })] })).toMatch(/100/);
    expect(erro({ ...base, blocos: [video({ previaId: "x" })] })).toMatch(/pré-visualização/i);
  });
});

describe("validarConteudoDoEstudo: fotos e capa", () => {
  it("foto sem descrição é recusada e a mensagem explica o leitor de tela", () => {
    const entrada = { ...base, blocos: [{ id: ID(3), tipo: "fotos", fotos: [{ imagemId: ID(60), descricao: "  ", legenda: null }] }] };
    expect(erro(entrada)).toMatch(/leitor de tela/);
    expect(erro(entrada)).toMatch(/Bloco 1/);
  });
  it("legenda de até 150 e descrição de até 200", () => {
    const com = (descricao: string, legenda: string) => ({
      ...base,
      blocos: [{ id: ID(3), tipo: "fotos", fotos: [{ imagemId: ID(60), descricao, legenda }] }],
    });
    expect(validarConteudoDoEstudo(com("d".repeat(200), "l".repeat(150))).ok).toBe(true);
    expect(erro(com("d".repeat(201), ""))).toMatch(/200/);
    expect(erro(com("d", "l".repeat(151)))).toMatch(/150/);
  });
  it("bloco de fotos sem foto é recusado", () => {
    expect(erro({ ...base, blocos: [{ id: ID(3), tipo: "fotos", fotos: [] }] })).toMatch(/ao menos uma foto/);
  });
  it("capa exige descrição; legenda vazia vira nulo", () => {
    expect(erro({ ...base, capa: { imagemId: ID(70), descricao: "" } })).toMatch(/capa.*leitor de tela/i);
    const r = validarConteudoDoEstudo({ ...base, capa: { imagemId: ID(70), descricao: " Capa " }, blocos: [fotos(3)] });
    expect(r.ok && r.valor.capa).toEqual({ imagemId: ID(70), descricao: "Capa" });
    expect(r.ok && r.valor.blocos[0]).toMatchObject({ fotos: [{ legenda: null }] });
  });
  it("mais de 20 fotos contando a capa é recusado", () => {
    expect(validarConteudoDoEstudo({ ...base, capa: { imagemId: ID(70), descricao: "c" }, blocos: [fotos(3, MAX_FOTOS - 1)] }).ok).toBe(true);
    expect(erro({ ...base, capa: { imagemId: ID(70), descricao: "c" }, blocos: [fotos(3, MAX_FOTOS)] })).toMatch(/20 fotos/);
  });
});

describe("validarConteudoDoEstudo: blocos em geral", () => {
  it("mais de 30 blocos é recusado, 30 é aceito", () => {
    const blocos = (n: number) => Array.from({ length: n }, (_, i) => texto(i + 1));
    expect(validarConteudoDoEstudo({ ...base, blocos: blocos(MAX_BLOCOS) }).ok).toBe(true);
    expect(erro({ ...base, blocos: blocos(MAX_BLOCOS + 1) })).toMatch(/30 blocos/);
  });
  it("id de bloco repetido, tipo desconhecido e bloco que não é objeto são recusados", () => {
    expect(erro({ ...base, blocos: [texto(1), texto(1)] })).toMatch(/repetidos/);
    expect(erro({ ...base, blocos: [{ id: ID(1), tipo: "audio" }] })).toMatch(/tipo de bloco desconhecido/);
    expect(erro({ ...base, blocos: ["x"] })).toMatch(/Bloco 1/);
    expect(erro({ ...base, blocos: [{ id: "x", tipo: "texto", texto: "a" }] })).toMatch(/Bloco 1/);
  });
  it("entrada que não é objeto é recusada", () => {
    expect(erro(null)).toMatch(/inválidos/);
    expect(erro("x")).toMatch(/inválidos/);
  });
});

describe("montarJsonDoBanco", () => {
  it("usa snake_case, mantém os ids e a ordem do array é a ordem do estudo", () => {
    const entrada = {
      ...base,
      capa: { imagemId: ID(70), descricao: "Capa" },
      blocos: [
        texto(2, "B"),
        { id: ID(1), tipo: "video", videoId: "dQw4w9WgXcQ", titulo: "V", previaId: ID(50) },
        { id: ID(3), tipo: "fotos", fotos: [{ imagemId: ID(60), descricao: "D", legenda: "L" }] },
      ],
    };
    const r = validarConteudoDoEstudo(entrada);
    if (!r.ok) throw new Error(r.mensagem);
    expect(montarJsonDoBanco(r.valor)).toEqual({
      p_capa: { imagem_id: ID(70), descricao: "Capa" },
      p_blocos: [
        { id: ID(2), tipo: "texto", texto: "B" },
        { id: ID(1), tipo: "video", video_id: "dQw4w9WgXcQ", titulo: "V", previa_id: ID(50) },
        { id: ID(3), tipo: "fotos", fotos: [{ imagem_id: ID(60), descricao: "D", legenda: "L" }] },
      ],
    });
  });
  it("sem capa envia nulo", () => {
    const r = validarConteudoDoEstudo(base);
    if (!r.ok) throw new Error(r.mensagem);
    expect(montarJsonDoBanco(r.valor).p_capa).toBeNull();
  });
});

describe("pior caso de tamanho do envio (R1)", () => {
  // 30 blocos de texto com 10.000 caracteres de 3 bytes cada ("€") e 30 com emojis de 4 bytes: o JSON que a Server
  // Action recebe tem de ficar abaixo de 2 MB (o teto fixado em next.config.ts, já que o padrão é 1 MB).
  it.each([
    ["€", 10000],
    ["😀", 5000],
  ])("30 blocos de %s", (c, vezes) => {
    const blocos = Array.from({ length: MAX_BLOCOS }, (_, i) => texto(i + 1, c.repeat(vezes)));
    const r = validarConteudoDoEstudo({ ...base, blocos });
    if (!r.ok) throw new Error(r.mensagem);
    const bytes = new TextEncoder().encode(JSON.stringify(montarJsonDoBanco(r.valor))).length;
    expect(bytes).toBeLessThan(2 * 1024 * 1024);
  });
});

describe("filtros de tela", () => {
  const MINISTERIO = "00000000-0000-4000-8000-0000000000aa";
  it("lista: valores estranhos voltam ao padrão, nunca dão erro", () => {
    expect(lerFiltrosDaLista({})).toEqual({ filtro: { tipo: "todos" }, busca: "", limite: 10 });
    expect(lerFiltrosDaLista({ f: "lixo", limite: "abc", q: undefined })).toEqual({ filtro: { tipo: "todos" }, busca: "", limite: 10 });
    expect(lerFiltrosDaLista({ f: "igreja" }).filtro).toEqual({ tipo: "igreja" });
    expect(lerFiltrosDaLista({ f: MINISTERIO.toUpperCase() }).filtro).toEqual({ tipo: "ministerio", id: MINISTERIO });
    expect(lerFiltrosDaLista({ f: ["igreja", "x"] }).filtro).toEqual({ tipo: "igreja" });
  });
  it("busca: aparada e limitada a 100 caracteres", () => {
    expect(lerFiltrosDaLista({ q: "  fé  " }).busca).toBe("fé");
    expect(lerFiltrosDaLista({ q: "a".repeat(300) }).busca.length).toBe(100);
  });
  it("limite: de 10 em 10, até o teto", () => {
    expect(lerLimite("20")).toBe(20);
    expect(lerLimite("15")).toBe(20);
    expect(lerLimite("0")).toBe(10);
    expect(lerLimite("-5")).toBe(10);
    expect(lerLimite("999999")).toBe(LIMITE_MAXIMO_LISTA);
    expect(lerFiltrosDaGestao({ limite: "999999" }).limite).toBe(LIMITE_MAXIMO_GESTAO);
  });
  it("gestão: escopo e situação combináveis; valores estranhos voltam ao padrão", () => {
    expect(lerFiltrosDaGestao({})).toEqual({ escopo: { tipo: "todos" }, situacao: null, limite: 10 });
    expect(lerFiltrosDaGestao({ escopo: "geral", situacao: "rascunho" })).toEqual({ escopo: { tipo: "geral" }, situacao: "rascunho", limite: 10 });
    expect(lerFiltrosDaGestao({ escopo: MINISTERIO, situacao: "arquivado" })).toMatchObject({ escopo: { tipo: "ministerio", id: MINISTERIO }, situacao: "arquivado" });
    expect(lerFiltrosDaGestao({ escopo: "x", situacao: "y" })).toMatchObject({ escopo: { tipo: "todos" }, situacao: null });
  });
  it("escopo da criação: 'geral' vira nulo, id vale, o resto é recusado", () => {
    expect(validarEscopo("geral")).toEqual({ ok: true, valor: null });
    expect(validarEscopo(MINISTERIO)).toEqual({ ok: true, valor: MINISTERIO });
    expect(validarEscopo("x").ok).toBe(false);
    expect(validarEscopo(undefined).ok).toBe(false);
  });
});
