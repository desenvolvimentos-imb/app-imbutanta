// T016: o rascunho das respostas no aparelho (D9). Só ids e o índice da pergunta; nunca o texto das alternativas.
// O ambiente é Node puro: o teste instala um `localStorage` falso (ou um que lança) e o remove no fim.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  chaveQuiz,
  disponivel,
  gravarRascunho,
  lerRascunho,
  limpar,
  limparTudo,
} from "@/lib/quiz/rascunho-local";

const PESSOA = "00000000-0000-0000-0000-0000000000a1";
const OUTRA = "00000000-0000-0000-0000-0000000000a2";
const QUIZ = "00000000-0000-0000-0000-0000000000b1";
const QUIZ2 = "00000000-0000-0000-0000-0000000000b2";
const V1 = "00000000-0000-0000-0000-0000000000c1";
const V2 = "00000000-0000-0000-0000-0000000000c2";
const T1 = "00000000-0000-0000-0000-0000000000d1";

function falso() {
  const dados = new Map<string, string>();
  return {
    dados,
    getItem: (k: string) => (dados.has(k) ? dados.get(k)! : null),
    setItem: (k: string, v: string) => void dados.set(k, v),
    removeItem: (k: string) => void dados.delete(k),
    key: (i: number) => [...dados.keys()][i] ?? null,
    get length() {
      return dados.size;
    },
    clear: () => dados.clear(),
  };
}

const rascunho = {
  versao: V1,
  tentativaId: T1,
  respostas: [{ pergunta_id: "p1", alternativa_id: "a1" }],
  indice: 2,
};

let armazem: ReturnType<typeof falso>;
beforeEach(() => {
  armazem = falso();
  (globalThis as { localStorage?: unknown }).localStorage = armazem;
});
afterEach(() => {
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

describe("rascunho local do quiz", () => {
  it("grava e lê por pessoa e quiz", () => {
    gravarRascunho(PESSOA, QUIZ, rascunho);
    expect(lerRascunho(PESSOA, QUIZ, V1)).toEqual(rascunho);
  });

  it("a chave tem o prefixo único e identifica pessoa e quiz", () => {
    expect(chaveQuiz(PESSOA, QUIZ)).toBe(`imbutanta:quiz:${PESSOA}:${QUIZ}`);
  });

  it("pessoa diferente não lê o rascunho de outra", () => {
    gravarRascunho(PESSOA, QUIZ, rascunho);
    expect(lerRascunho(OUTRA, QUIZ, V1)).toBeNull();
  });

  it("versão guardada diferente da do servidor descarta (e apaga)", () => {
    gravarRascunho(PESSOA, QUIZ, rascunho);
    expect(lerRascunho(PESSOA, QUIZ, V2)).toBeNull();
    expect(armazem.dados.size).toBe(0);
  });

  it("limpar apaga só a chave pedida", () => {
    gravarRascunho(PESSOA, QUIZ, rascunho);
    gravarRascunho(PESSOA, QUIZ2, rascunho);
    limpar(PESSOA, QUIZ);
    expect(lerRascunho(PESSOA, QUIZ, V1)).toBeNull();
    expect(lerRascunho(PESSOA, QUIZ2, V1)).toEqual(rascunho);
  });

  it("limparTudo apaga todas as chaves imbutanta:quiz:* e nenhuma outra", () => {
    gravarRascunho(PESSOA, QUIZ, rascunho);
    gravarRascunho(OUTRA, QUIZ2, rascunho);
    armazem.setItem("outra-coisa", "fica");
    armazem.setItem("imbutanta:outro:x", "fica");
    limparTudo();
    expect([...armazem.dados.keys()].sort()).toEqual(["imbutanta:outro:x", "outra-coisa"]);
  });

  it("lixo guardado na chave vale como ausente", () => {
    armazem.setItem(chaveQuiz(PESSOA, QUIZ), "{não é json");
    expect(lerRascunho(PESSOA, QUIZ, V1)).toBeNull();
    armazem.setItem(chaveQuiz(PESSOA, QUIZ), JSON.stringify({ versao: V1 }));
    expect(lerRascunho(PESSOA, QUIZ, V1)).toBeNull();
  });

  it("guarda só ids e índice: nenhum texto de alternativa", () => {
    gravarRascunho(PESSOA, QUIZ, {
      ...rascunho,
      respostas: [{ pergunta_id: "p1", alternativa_id: "a1", texto: "Texto da alternativa" } as never],
    });
    const bruto = armazem.getItem(chaveQuiz(PESSOA, QUIZ))!;
    expect(bruto).not.toContain("Texto da alternativa");
    expect(Object.keys(JSON.parse(bruto)).sort()).toEqual(["indice", "respostas", "tentativaId", "versao"]);
  });

  it("disponivel é verdadeiro com localStorage funcionando", () => {
    expect(disponivel()).toBe(true);
  });
});

describe("sem localStorage (modo privado, bloqueado ou ausente)", () => {
  function quebrado() {
    const lanca = () => {
      throw new Error("bloqueado");
    };
    Object.defineProperty(globalThis, "localStorage", { configurable: true, get: lanca });
  }
  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it("nada quebra e disponivel devolve false", () => {
    quebrado();
    expect(disponivel()).toBe(false);
    expect(() => gravarRascunho(PESSOA, QUIZ, rascunho)).not.toThrow();
    expect(lerRascunho(PESSOA, QUIZ, V1)).toBeNull();
    expect(() => limpar(PESSOA, QUIZ)).not.toThrow();
    expect(() => limparTudo()).not.toThrow();
  });

  it("ausente também não quebra", () => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
    expect(disponivel()).toBe(false);
    expect(lerRascunho(PESSOA, QUIZ, V1)).toBeNull();
  });
});
