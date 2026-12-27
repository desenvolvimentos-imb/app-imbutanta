import { describe, expect, it } from "vitest";
import { duracaoTotal, editavelDoItem, horariosDosMomentos, lerMomentos, momentoVazio, moverNaLista, textoDaDuracao } from "@/lib/cultos/folha";
import { buscarMusicas, linkDeMusicaValido, textoDoUso, tomNoCulto, TONS } from "@/lib/musicas/tipos";

const momento = (parte: Partial<ReturnType<typeof momentoVazio>>) => ({ ...momentoVazio(), ...parte });

describe("ordem do culto", () => {
  it("calcula os horários até o primeiro momento sem duração", () => {
    const lista = [{ duracao_min: 20 }, { duracao_min: 45 }, { duracao_min: null }, { duracao_min: 5 }];
    expect(horariosDosMomentos("19:00:00", lista)).toEqual(["19:00", "19:20", "20:05", null]);
    expect(horariosDosMomentos(null, lista)).toEqual([null, null, null, null]);
    expect(horariosDosMomentos("23:50", [{ duracao_min: 20 }, { duracao_min: 5 }])).toEqual(["23:50", "00:10"]);
  });
  it("escreve durações", () => {
    expect([5, 60, 65, 90].map(textoDaDuracao)).toEqual(["5 min", "1h", "1h05", "1h30"]);
    expect(duracaoTotal([{ duracao_min: 10 }, { duracao_min: null }, { duracao_min: 5 }])).toBe(15);
  });
  it("ignora linhas vazias e aponta a que tem problema", () => {
    expect(lerMomentos([momentoVazio(), momento({ titulo: " Palavra ", duracao: "40" })])).toMatchObject({ ok: true, momentos: [{ titulo: "Palavra", duracao_min: 40, responsavel_id: null }] });
    expect(lerMomentos([momento({ titulo: "Palavra" }), momento({ duracao: "10" })])).toMatchObject({ ok: false, erro: expect.stringContaining("Momento 2") });
    expect(lerMomentos([momento({ titulo: "Palavra", duracao: "241" })])).toMatchObject({ ok: false });
  });
  it("pessoa com conta vale mais que o nome escrito", () => {
    expect(lerMomentos([momento({ titulo: "Oferta", responsavelId: "x", responsavelNome: "Y" })])).toMatchObject({ momentos: [{ responsavel_id: "x", responsavel_nome: "" }] });
  });
  it("copiar um item não traz id nem responsável", () => {
    expect(editavelDoItem({ titulo: "Oferta", duracao_min: 5, observacao: "" })).toMatchObject({ id: null, titulo: "Oferta", duracao: "5", responsavelId: "", responsavelNome: "" });
  });
  it("move sem sair da lista", () => {
    expect(moverNaLista(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(moverNaLista(["a", "b"], 1, 1)).toEqual(["a", "b"]);
  });
});

describe("músicas", () => {
  it("busca sem acento por título ou autor", () => {
    const lista = [{ titulo: "Canção Um", autor: "Pessoa 01" }, { titulo: "Outra", autor: "Pessoa 02" }];
    expect(buscarMusicas(lista, "CANCAO")).toHaveLength(1);
    expect(buscarMusicas(lista, "pessoa 02")).toEqual([lista[1]]);
    expect(buscarMusicas(lista, " ")).toHaveLength(2);
  });
  it("aceita só link http(s)", () => {
    expect(["", "https://exemplo.teste/a", "javascript:alert(1)", "https://a b"].map(linkDeMusicaValido)).toEqual([true, true, false, false]);
  });
  it("tom do culto vale mais que o da biblioteca, e todos passam na regra do banco", () => {
    expect(tomNoCulto({ tom: "", tom_original: "G" })).toBe("G");
    expect(tomNoCulto({ tom: "A", tom_original: "G" })).toBe("A");
    expect(TONS.every((t) => /^([A-G](#|b)?m?)?$/.test(t))).toBe(true);
  });
  it("diz quantas vezes foi usada", () => {
    expect(textoDoUso({ ultima: null, vezes: 0 })).toBe("Ainda não usada");
    expect(textoDoUso({ ultima: "2026-12-01", vezes: 1 })).toBe("1 vez em 12 meses");
  });
});
