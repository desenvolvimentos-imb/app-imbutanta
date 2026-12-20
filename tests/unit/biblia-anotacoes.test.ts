import { describe, expect, it } from "vitest";
import {
  anotacaoValida,
  aplicarAnotacoes,
  deslocarAnotacoes,
  fixarReferencia,
  removerAnotacoesEm,
  suprimirOcorrencia,
  validarAnotacoes,
} from "@/lib/biblia/anotacoes";
import { detectarReferencias } from "@/lib/biblia/referencias";
import type { Anotacao } from "@/lib/biblia/validacao";
import { CATALOGO_TESTE as C } from "../fixtures/biblia";

let n = 0;
const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;

describe("anotações editoriais", () => {
  const texto = "Leia Jo 3.16 hoje.";
  const o = detectarReferencias(texto, C)[0];

  it("'Manter como texto' remove o link para todos (FR-014)", () => {
    expect(aplicarAnotacoes(texto, [], C)).toHaveLength(1);
    const itens = suprimirOcorrencia(texto, [], o, id);
    expect(itens).toEqual([expect.objectContaining({ tipo: "ignorar", inicio: o.inicio, fim: o.fim, texto_esperado: "Jo 3.16" })]);
    expect(aplicarAnotacoes(texto, itens, C)).toEqual([]);
  });

  it("remover a supressão devolve o link automático", () => {
    const itens = suprimirOcorrencia(texto, [], o, id);
    expect(aplicarAnotacoes(texto, removerAnotacoesEm(itens, o.inicio, o.fim), C)).toHaveLength(1);
  });

  it("referência explícita usa o alvo canônico, mesmo que o rótulo não seja reconhecido", () => {
    const t = "Veja o capítulo do amor";
    const itens = fixarReferencia(t, [], 7, 23, { livro: "1-joao", trechos: [{ capitulo: 3, inicio: 1 }] }, id);
    expect(detectarReferencias(t, C)).toEqual([]);
    const seg = aplicarAnotacoes(t, itens, C);
    expect(seg).toEqual([expect.objectContaining({ origem: "explicita", texto: "capítulo do amor" , referencia: { livro: "1-joao", trechos: [{ capitulo: 3, inicio: 1 }] } })]);
  });

  it("explícita e automática nunca se sobrepõem; a decisão nova substitui a anterior do mesmo intervalo", () => {
    const a = fixarReferencia(texto, [], o.inicio, o.fim, { livro: "joao", trechos: [{ capitulo: 3, inicio: 17 }] }, id);
    const seg = aplicarAnotacoes(texto, a, C);
    expect(seg).toHaveLength(1);
    expect(seg[0].origem).toBe("explicita");
    const b = suprimirOcorrencia(texto, a, o, id);
    expect(b).toHaveLength(1);
    expect(b[0].tipo).toBe("ignorar");
    expect(aplicarAnotacoes(texto, b, C)).toEqual([]);
  });

  it("anotação que não confere com o texto é ignorada na exibição e rejeitada ao salvar", () => {
    const ruim: Anotacao = { id: id(), tipo: "ignorar", inicio: 0, fim: 4, texto_esperado: "outro" };
    expect(anotacaoValida(texto, ruim)).toBe(false);
    expect(validarAnotacoes(texto, [ruim]).ok).toBe(false);
    expect(aplicarAnotacoes(texto, [ruim], C)).toHaveLength(1);
  });

  it("validação rejeita sobreposição, fora do texto e alvo inexistente no catálogo", () => {
    const a = suprimirOcorrencia(texto, [], o, id)[0];
    expect(validarAnotacoes(texto, [a]).ok).toBe(true);
    expect(validarAnotacoes(texto, [a, { ...a, id: id(), inicio: a.inicio + 1, fim: a.fim, texto_esperado: texto.slice(a.inicio + 1, a.fim) }]).ok).toBe(false);
    expect(validarAnotacoes(texto, [{ ...a, fim: 999 }]).ok).toBe(false);
    const alvoRuim = fixarReferencia(texto, [], 0, 4, { livro: "daniel", trechos: [{ capitulo: 1 }] }, id);
    expect(validarAnotacoes(texto, alvoRuim, C).ok).toBe(false);
  });
});

describe("deslocamento na edição", () => {
  const antigo = "Leia Jo 3.16 hoje.";
  const o = detectarReferencias(antigo, C)[0];
  const itens = suprimirOcorrencia(antigo, [], o, id);

  it("alteração antes desloca", () => {
    const novo = "Por favor, leia Jo 3.16 hoje.".replace("leia", "Leia");
    const r = deslocarAnotacoes(antigo, novo, itens);
    expect(r).toHaveLength(1);
    expect(novo.slice(r[0].inicio, r[0].fim)).toBe("Jo 3.16");
  });

  it("alteração depois mantém", () => {
    const r = deslocarAnotacoes(antigo, antigo + " Amém.", itens);
    expect(r).toEqual(itens);
  });

  it("edição que intercepta o trecho remove a anotação", () => {
    expect(deslocarAnotacoes(antigo, "Leia Jo 3.17 hoje.", itens)).toEqual([]);
    expect(deslocarAnotacoes(antigo, "Leia Jo hoje.", itens)).toEqual([]);
  });

  it("inserção colada no fim ou no começo não invade a anotação", () => {
    const fim = deslocarAnotacoes(antigo, "Leia Jo 3.16, hoje.", itens);
    expect(fim).toHaveLength(1);
    const ini = deslocarAnotacoes(antigo, "Leia, Jo 3.16 hoje.", itens);
    expect(ini).toHaveLength(1);
    expect("Leia, Jo 3.16 hoje.".slice(ini[0].inicio, ini[0].fim)).toBe("Jo 3.16");
  });

  it("sem mudança devolve a mesma coisa; texto vazio não quebra", () => {
    expect(deslocarAnotacoes(antigo, antigo, itens)).toEqual(itens);
    expect(deslocarAnotacoes(antigo, "", itens)).toEqual([]);
  });

  it("offsets UTF-16: texto com emoji antes do trecho", () => {
    const t = "😀 Jo 3.16";
    const oc = detectarReferencias(t, C)[0];
    const a = suprimirOcorrencia(t, [], oc, id);
    expect(t.slice(a[0].inicio, a[0].fim)).toBe("Jo 3.16");
    const r = deslocarAnotacoes(t, "😀😀 Jo 3.16", a);
    expect("😀😀 Jo 3.16".slice(r[0].inicio, r[0].fim)).toBe("Jo 3.16");
  });
});
