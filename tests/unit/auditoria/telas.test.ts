// Auditoria (009): conversão das visitas de uma tela em medições, a ordem das partidas e a
// comparação da caracterização (texto visível). Todos os valores são fictícios.
import { describe, expect, it } from "vitest";
import { compararTexto, limparTexto } from "../../../scripts/auditoria/lib/caracterizacao";
import { TELAS, medicoesDeTela, ordemDaPartida, type Visita } from "../../../scripts/auditoria/lib/telas";

const visita = (extras: Partial<Visita> = {}): Visita => ({
  ttfb: 300,
  fcp: 1200,
  lcp: 1800,
  carga: 2500,
  requisicoes: 12,
  bytes: 150000,
  bytesJs: 100000,
  chamadas: { total: 6, auth: 2, tabelas: 3, funcoes: 1, sequenciais: 4, repetidas: 1 },
  ...extras,
});

const cinco = (variar: (i: number) => Partial<Visita>) => Array.from({ length: 5 }, (_, i) => visita(variar(i)));
const porId = (lista: ReturnType<typeof medicoesDeTela>, id: string) => lista.find((m) => m.id === id)!;

describe("medicoesDeTela", () => {
  const medicoes = medicoesDeTela("inicio", "quente", cinco((i) => ({ lcp: 1700 + i * 50 })), { ambiente: "local-producao" });

  it("nomeia cada medição como tela.<tela>.<estado>.<métrica>, na área desempenho", () => {
    expect(porId(medicoes, "tela.inicio.quente.lcp")).toMatchObject({ area: "desempenho", unidade: "ms", ambiente: "local-producao" });
  });

  it("tempo vira mediana com faixa", () => {
    expect(porId(medicoes, "tela.inicio.quente.lcp")).toMatchObject({ valor: 1800, faixa: { min: 1700, max: 1900 }, repeticoes: 5, exata: false });
  });

  it("contagem igual em todas as visitas é exata e não tem faixa", () => {
    const m = porId(medicoes, "tela.inicio.quente.chamadas.sequenciais");
    expect(m).toMatchObject({ valor: 4, exata: true, repeticoes: 1 });
    expect(m.faixa).toBeUndefined();
  });

  it("contagem que varia entre visitas deixa de ser exata e ganha faixa", () => {
    const variando = medicoesDeTela("inicio", "fria", cinco((i) => ({ requisicoes: 12 + (i % 2) })), { ambiente: "local-producao" });
    expect(porId(variando, "tela.inicio.fria.requisicoes")).toMatchObject({ exata: false, faixa: { min: 12, max: 13 } });
  });

  it("traz as seis contagens de chamadas ao banco", () => {
    for (const campo of ["total", "auth", "tabelas", "funcoes", "sequenciais", "repetidas"]) {
      expect(porId(medicoes, `tela.inicio.quente.chamadas.${campo}`)).toBeDefined();
    }
  });

  it("sem registrador de chamadas (produção), não inventa as contagens", () => {
    const producao = medicoesDeTela("entrada", "quente", cinco(() => ({ chamadas: undefined })), { ambiente: "producao" });
    expect(producao.some((m) => m.id.includes(".chamadas."))).toBe(false);
  });

  it("com prefixo, os ids não colidem com os do servidor local", () => {
    const fora = medicoesDeTela("entrada", "fria", cinco(() => ({})), { ambiente: "producao", prefixo: "producao.tela" });
    expect(fora.every((m) => m.id.startsWith("producao.tela.entrada.fria."))).toBe(true);
    const local = medicoesDeTela("entrada", "fria", cinco(() => ({})), { ambiente: "local-producao" });
    expect(local.every((m) => m.id.startsWith("tela.entrada.fria."))).toBe(true);
  });

  it("recusa menos de 5 visitas, a não ser onde o mínimo foi baixado de propósito (produção)", () => {
    const poucas = [visita(), visita(), visita()];
    expect(() => medicoesDeTela("entrada", "fria", poucas, { ambiente: "producao" })).toThrow(/pelo menos 5/);
    const lista = medicoesDeTela("entrada", "fria", poucas, { ambiente: "producao", minimo: 2 });
    expect(porId(lista, "tela.entrada.fria.lcp").nota).toMatch(/amostra pequena/);
  });

  it("ignora LCP ausente em uma visita, mas ainda exige o mínimo de visitas válidas", () => {
    const comFalha = [...cinco(() => ({})), visita({ lcp: null })];
    expect(porId(medicoesDeTela("inicio", "quente", comFalha, { ambiente: "x" }), "tela.inicio.quente.lcp").repeticoes).toBe(5);
    const poucasValidas = [visita({ lcp: null }), ...cinco(() => ({})).slice(0, 4)];
    expect(() => medicoesDeTela("inicio", "quente", poucasValidas, { ambiente: "x" })).toThrow();
  });
});

describe("TELAS", () => {
  it("só as telas sem login (entrada e publica) podem ser medidas em produção", () => {
    expect(TELAS.filter((t) => t.producao).map((t) => t.id).sort()).toEqual(["entrada", "publica"]);
    expect(TELAS.filter((t) => t.producao).every((t) => t.ator === "visitante")).toBe(true);
  });

  it("os identificadores são únicos", () => {
    expect(new Set(TELAS.map((t) => t.id)).size).toBe(TELAS.length);
  });
});

describe("ordemDaPartida", () => {
  it("gira a ordem a cada partida do servidor e volta ao começo", () => {
    expect(ordemDaPartida(["a", "b", "c"], 0)).toEqual(["a", "b", "c"]);
    expect(ordemDaPartida(["a", "b", "c"], 1)).toEqual(["b", "c", "a"]);
    expect(ordemDaPartida(["a", "b", "c"], 3)).toEqual(["a", "b", "c"]);
  });

  it("com todas as telas, cada uma abre uma partida diferente em cinco partidas", () => {
    const primeiras = [0, 1, 2, 3, 4].map((p) => ordemDaPartida(TELAS.map((t) => t.id), p)[0]);
    expect(new Set(primeiras).size).toBe(5);
  });
});

describe("limparTexto", () => {
  it("tira espaços sobrando e linhas vazias, uma linha por trecho", () => {
    expect(limparTexto("  Olá   mundo \n\n\n  Segunda   linha\n")).toBe("Olá mundo\nSegunda linha");
  });

  it("exclui só o ruído conhecido, pelo nome", () => {
    expect(limparTexto("Início\nNext.js 16.4.6\nOpen Next.js Dev Tools\nEscalas")).toBe("Início\nEscalas");
  });
});

describe("compararTexto (caracterização)", () => {
  it("textos iguais são 'igual'", () => {
    expect(compararTexto("a\nb", "a\nb")).toEqual({ igual: true, adicionadas: [], removidas: [], soNaOrdem: false });
  });

  it("diz o que entrou e o que saiu", () => {
    const r = compararTexto("a\nb\nc", "a\nc\nd");
    expect(r.igual).toBe(false);
    expect(r.adicionadas).toEqual(["d"]);
    expect(r.removidas).toEqual(["b"]);
  });

  it("as mesmas linhas em outra ordem NÃO são iguais (a tela mudou), e o relatório diz que é só a ordem", () => {
    const r = compararTexto("a\nb", "b\na");
    expect(r.igual).toBe(false);
    expect(r.soNaOrdem).toBe(true);
  });

  it("conta linhas repetidas (uma a mais é diferença)", () => {
    expect(compararTexto("a\na", "a\na\na").adicionadas).toEqual(["a"]);
  });

  it("compara contra texto vazio sem quebrar", () => {
    expect(compararTexto("", "a").adicionadas).toEqual(["a"]);
    expect(compararTexto("a", "").removidas).toEqual(["a"]);
  });
});
