import { describe, expect, it } from "vitest";
import {
  abasVisiveis, consultaPreEscolhida, etiquetasDeAptidao, itensDeAtencao, secoesDoPainel,
} from "@/lib/ministerios/organizacao";

describe("abasVisiveis", () => {
  it("quem gere vê as três abas", () => expect(abasVisiveis({ gere: true, participa: false })).toEqual(["escalas", "equipe", "ajustes"]));
  it("participante comum não vê Ajustes", () => expect(abasVisiveis({ gere: false, participa: true })).toEqual(["escalas", "equipe"]));
  it("quem não participa nem gere não vê abas", () => expect(abasVisiveis({ gere: false, participa: false })).toEqual([]));
});

describe("itensDeAtencao", () => {
  it("não mostra itens zerados", () => expect(itensDeAtencao({ vagasAbertas: 0, pedidos: 0, consultasAbertas: 0 }, true)).toEqual([]));
  it("concorda no singular e no plural", () => {
    const t = itensDeAtencao({ vagasAbertas: 1, pedidos: 3, consultasAbertas: 2 }, true).map((i) => i.texto);
    expect(t).toEqual(["1 escala com vaga aberta", "3 pedidos de entrada", "2 consultas de disponibilidade abertas"]);
  });
  it("pedidos e consultas só para quem gere", () =>
    expect(itensDeAtencao({ vagasAbertas: 2, pedidos: 3, consultasAbertas: 1 }, false).map((i) => i.id)).toEqual(["vagas"]));
});

describe("etiquetasDeAptidao", () => {
  const funcoes = [{ id: "a", nome: "Vocal" }, { id: "b", nome: "Violão" }, { id: "c", nome: "Bateria" }];
  it("principais primeiro", () =>
    expect(etiquetasDeAptidao([{ funcao_id: "b", tipo: "secundaria" }, { funcao_id: "c", tipo: "principal" }], funcoes)).toEqual(["Bateria", "Violão"]));
  it("sem aptidão devolve lista vazia", () => expect(etiquetasDeAptidao([], funcoes)).toEqual([]));
  it("ignora função desconhecida", () => expect(etiquetasDeAptidao([{ funcao_id: "x", tipo: "principal" }], funcoes)).toEqual([]));
});

describe("secoesDoPainel", () => {
  it("sem geração: só aptidões, papel e remover", () =>
    expect(secoesDoPainel({ gere: true, ativo: true, temGeracao: false })).toEqual(["aptidoes", "papel", "remover"]));
  it("com geração: acrescenta os cadastros do Louvor e o selo de sexo", () =>
    expect(secoesDoPainel({ gere: true, ativo: true, temGeracao: true })).toEqual(["aptidoes", "papel", "remover", "grupo", "dependencias", "excecoes", "sexo"]));
  it("ministério desativado ou sem gestão: nenhuma seção de edição", () => {
    expect(secoesDoPainel({ gere: true, ativo: false, temGeracao: true })).toEqual([]);
    expect(secoesDoPainel({ gere: false, ativo: true, temGeracao: true })).toEqual([]);
  });
});

describe("consultaPreEscolhida", () => {
  it("escolhe a aberta de data mais tardia", () =>
    expect(consultaPreEscolhida([
      { id: "1", aberta: true, primeira_data: "2026-12-06" },
      { id: "2", aberta: true, primeira_data: "2027-01-03" },
      { id: "3", aberta: false, primeira_data: "2027-02-07" },
    ])).toBe("2"));
  it("empate: a primeira da lista", () =>
    expect(consultaPreEscolhida([{ id: "1", aberta: true, primeira_data: "2027-01-03" }, { id: "2", aberta: true, primeira_data: "2027-01-03" }])).toBe("1"));
  it("sem consulta aberta devolve null", () => expect(consultaPreEscolhida([{ id: "1", aberta: false, primeira_data: null }])).toBeNull());
});
