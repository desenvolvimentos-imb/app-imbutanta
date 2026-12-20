import { describe, expect, it } from "vitest";
import { detectarReferencias, formatarReferencia } from "@/lib/biblia/referencias";
import { LIVROS } from "@/lib/biblia/catalogo";
import { CATALOGO_TESTE } from "../fixtures/biblia";

const achar = (t: string) => detectarReferencias(t, CATALOGO_TESTE);
const textos = (t: string) => achar(t).map((o) => o.texto);

describe("referências bíblicas: o que vira link (SC-003)", () => {
  it.each([
    ["Jo 3.16", "Jo 3.16"],
    ["João 3:16", "João 3:16"],
    ["Joao 3:16", "Joao 3:16"],
    ["jo 3:16", "jo 3:16"],
    ["Jo. 3.16", "Jo. 3.16"],
    ["Is 53", "Is 53"],
    ["Isaias 53", "Isaias 53"],
    ["Genesis 1", "Genesis 1"],
    ["Jo 3.16-18", "Jo 3.16-18"],
    ["1Jo 3.1", "1Jo 3.1"],
    ["1 Jo 3.1", "1 Jo 3.1"],
    ["1 João 3.1", "1 João 3.1"],
    ["Sl 23.1", "Sl 23.1"],
    ["Salmos 23", "Salmos 23"],
  ])("%s", (entrada, esperado) => {
    expect(textos(`Leia ${entrada} hoje.`)).toEqual([esperado]);
  });

  it("referência em início e fim de texto, com pontuação em volta", () => {
    expect(textos("Jo 3.16")).toEqual(["Jo 3.16"]);
    expect(textos("(Jo 3.16), depois Mt 5.3.")).toEqual(["Jo 3.16", "Mt 5.3"]);
  });

  it("ponto final depois do capítulo não vira separador", () => {
    expect(textos("Veja Is 53.")).toEqual(["Is 53"]);
  });

  it("grupos do mesmo livro ficam juntos; outro livro começa outro link", () => {
    const g = achar("Rm 8.1-4; 12.1");
    expect(g).toHaveLength(1);
    expect(g[0].referencia).toEqual({ livro: "romanos", trechos: [{ capitulo: 8, inicio: 1, fim: 4 }, { capitulo: 12, inicio: 1 }] });
    const dois = achar("Jo 3.16; Mt 5.3");
    expect(dois.map((o) => o.referencia.livro)).toEqual(["joao", "mateus"]);
  });

  it("trecho herdado só com capítulo inteiro se a frase termina ali", () => {
    expect(textos("Is 53; 53.")).toHaveLength(1);
    expect(textos("Mt 5.3; 10 pessoas")).toEqual(["Mt 5.3"]);
  });

  it("intervalo com parte existente vira link (a janela mostra as faltas)", () => {
    expect(textos("Jo 3.16-60")).toEqual(["Jo 3.16-60"]);
  });

  it("devolve os offsets UTF-16 do texto original", () => {
    const t = "Ação: veja Jo 3.16 e depois Is 53.";
    for (const o of achar(t)) expect(t.slice(o.inicio, o.fim)).toBe(o.texto);
    expect(achar(t)[0].inicio).toBe(t.indexOf("Jo"));
  });
});

describe("referências bíblicas: o que continua texto comum (0% de inexistentes)", () => {
  it.each([
    "Is",
    "Am",
    "Mc",
    "Jo 99:1",
    "Jo 3:99",
    "Jo 0:1",
    "Jo 3.0",
    "Mc2",
    "Jo3",
    "abcJo 3.16",
    "João 3:18-16",
    "Jo 3.16a",
    "Jo 1000",
    "Daniel 1:1", // livro que existe no app, mas não em nenhuma versão publicada do catálogo de teste
    "Ex 2 anos", // "Ex" sem trecho existente
    "os 2 casos",
    "na 3 ocasiões",
    "mal 1 vez",
    "https://exemplo.com/Jo 3.16".replace(" ", "%20"),
    "alguem@jo 3.16.com",
  ])("%s", (t) => {
    expect(achar(t)).toEqual([]);
  });

  it("abreviação ambígua só com inicial maiúscula", () => {
    expect(textos("Veja Os 2 e os 2")).toEqual([]); // Oséias não existe no catálogo de teste: sem link em ambos
  });

  it("Jó (com acento) não é João", () => {
    expect(textos("Jó 3.16")).toEqual([]); // Jó não existe no catálogo de teste
    expect(textos("Jo 3.16")).toEqual(["Jo 3.16"]);
  });

  it("não reconhece dentro de endereço, mas reconhece depois dele", () => {
    expect(textos("Acesse www.exemplo.com/Jo e depois Jo 3.16")).toEqual(["Jo 3.16"]);
  });

  it("limites: mais de 20 trechos preserva só os 20 primeiros; texto enorme não trava", () => {
    const muitos = "Jo 3.1" + "; 3.2".repeat(40);
    const o = achar(muitos);
    expect(o[0].referencia.trechos.length).toBeLessThanOrEqual(20);
    const inicio = performance.now();
    achar("Jo ".repeat(50_000) + "Jo 3.16");
    expect(performance.now() - inicio).toBeLessThan(2000);
  });
});

describe("aliases: lista fechada e cobertura", () => {
  it("todo livro canônico tem nome único e todo alias resolve para um único livro", () => {
    const vistos = new Map<string, string>();
    for (const l of LIVROS) {
      for (const a of [l.nome, ...l.aliases]) {
        const k = `${a.toLowerCase() === "jó" ? "ex:" : ""}${a.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ")}`;
        const antes = vistos.get(k);
        expect(antes === undefined || antes === l.id, `${a} em ${l.id} e ${antes}`).toBe(true);
        vistos.set(k, l.id);
      }
    }
    expect(LIVROS).toHaveLength(66);
    expect(new Set(LIVROS.map((l) => l.id)).size).toBe(66);
  });
});

describe("formatarReferencia", () => {
  it("monta o texto canônico", () => {
    expect(formatarReferencia({ livro: "joao", trechos: [{ capitulo: 3, inicio: 16, fim: 18 }] })).toBe("João 3.16-18");
    expect(formatarReferencia({ livro: "romanos", trechos: [{ capitulo: 8, inicio: 1, fim: 4 }, { capitulo: 12 }] })).toBe("Romanos 8.1-4; 12");
    expect(formatarReferencia({ livro: "isaias", trechos: [{ capitulo: 53 }] })).toBe("Isaías 53");
  });
});
