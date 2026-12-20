import { describe, expect, it } from "vitest";
import {
  aplicarLote,
  aplicarOperacao,
  calibrar,
  chaveDaMarcacao,
  compararRelogios,
  enfileirar,
  esperaDeRetry,
  estadoInicial,
  filaVazia,
  limparDados,
  momentoDaAcao,
  proximoLote,
  removerEnviadas,
  TOLERANCIA_RELOGIO_MS,
  validarFila,
  type Operacao,
} from "@/lib/biblia/fila";

const G = "gen-1";
const alvo = { versao: "teste-a", livro: "joao", capitulo: 3, versiculo: 16 };
const marca = (id: string, momento: number, sequencia: number, marcada: boolean): Operacao => ({ id, tipo: "definir_marcacao", momento, sequencia, ...alvo, marcada });
const k = chaveDaMarcacao(alvo);

describe("ordem de conflito (FR-023)", () => {
  it("vence o maior (momento, sequência, id)", () => {
    const r = (momento: number, sequencia: number, operacao: string) => ({ momento, sequencia, operacao });
    expect(compararRelogios(r(2, 0, "a"), r(1, 9, "z"))).toBeGreaterThan(0);
    expect(compararRelogios(r(1, 2, "a"), r(1, 1, "z"))).toBeGreaterThan(0);
    expect(compararRelogios(r(1, 1, "b"), r(1, 1, "a"))).toBeGreaterThan(0);
    expect(compararRelogios(r(1, 1, "a"), r(1, 1, "a"))).toBe(0);
  });

  it("chegada fora de ordem: a desmarcação nova vence a marcação antiga que chega depois", () => {
    let e = estadoInicial(G);
    e = aplicarOperacao(e, marca("b", 2000, 1, false)).estado;
    const tardia = aplicarOperacao(e, marca("a", 1000, 1, true));
    expect(tardia.resultado).toBe("superada");
    expect(tardia.estado.marcacoes.get(k)?.marcada).toBe(false);
  });

  it("desmarcar deixa tombstone (linha com marcada=false) e uma operação mais nova marca de novo", () => {
    let e = estadoInicial(G);
    e = aplicarOperacao(e, marca("a", 1000, 1, true)).estado;
    e = aplicarOperacao(e, marca("b", 2000, 2, false)).estado;
    expect(e.marcacoes.get(k)).toMatchObject({ marcada: false });
    e = aplicarOperacao(e, marca("c", 3000, 3, true)).estado;
    expect(e.marcacoes.get(k)?.marcada).toBe(true);
  });

  it("desempate determinístico com mesmo instante e sequência", () => {
    const um = aplicarOperacao(aplicarOperacao(estadoInicial(G), marca("a", 5, 1, true)).estado, marca("b", 5, 1, false)).estado;
    const outro = aplicarOperacao(aplicarOperacao(estadoInicial(G), marca("b", 5, 1, false)).estado, marca("a", 5, 1, true)).estado;
    expect(um.marcacoes.get(k)?.marcada).toBe(false);
    expect(outro.marcacoes.get(k)?.marcada).toBe(false); // qualquer ordem de chegada converge
  });

  it("idempotência: reenviar a mesma operação é 'repetida' e não muda a revisão", () => {
    const op = marca("a", 1000, 1, true);
    const e1 = aplicarOperacao(estadoInicial(G), op);
    const e2 = aplicarOperacao(e1.estado, op);
    expect(e1.resultado).toBe("aplicada");
    expect(e2.resultado).toBe("repetida");
    expect(e2.estado.revisao).toBe(e1.estado.revisao);
  });

  it("operação ultrapassada reenviada é 'superada', sem reconstruir histórico", () => {
    let e = aplicarOperacao(estadoInicial(G), marca("a", 1000, 1, true)).estado;
    e = aplicarOperacao(e, marca("b", 2000, 2, false)).estado;
    expect(aplicarOperacao(e, marca("a", 1000, 1, true)).resultado).toBe("superada");
  });

  it("posição e preferência têm relógios independentes", () => {
    let e = aplicarOperacao(estadoInicial(G), { id: "p1", tipo: "definir_preferencia", momento: 5000, sequencia: 1, versao: "teste-b" }).estado;
    e = aplicarOperacao(e, { id: "p2", tipo: "definir_posicao", momento: 1000, sequencia: 2, versao: "teste-a", livro: "joao", capitulo: 3 }).estado;
    expect(e.preferencia?.versao).toBe("teste-b");
    expect(e.posicao?.versao).toBe("teste-a"); // a posição mais antiga não é barrada pela preferência mais nova
  });
});

describe("lote", () => {
  const hora = 1_000_000;
  it("aplica tudo ou nada", () => {
    const ok = aplicarLote(estadoInicial(G), G, [marca("a", 1, 1, true), marca("b", 2, 2, false)], hora);
    expect(ok.ok && ok.resultados).toEqual(["aplicada", "aplicada"]);
    expect(aplicarLote(estadoInicial(G), G, [], hora)).toEqual({ ok: false, erro: "lote_invalido" });
    expect(aplicarLote(estadoInicial(G), G, Array.from({ length: 101 }, (_, i) => marca(`i${i}`, 1, i, true)), hora)).toEqual({ ok: false, erro: "lote_invalido" });
  });

  it("geração antiga é recusada e não ressuscita dados após limpar", () => {
    let e = aplicarOperacao(estadoInicial(G), marca("a", 1000, 1, true)).estado;
    e = limparDados(e, "gen-2");
    expect(e.marcacoes.size).toBe(0);
    expect(aplicarLote(e, G, [marca("a", 1000, 1, true)], hora)).toEqual({ ok: false, erro: "geracao_obsoleta" });
    expect(e.marcacoes.size).toBe(0);
  });

  it("instante além de hora do servidor + 5 min é relogio_invalido e nada é escrito", () => {
    const limite = hora + TOLERANCIA_RELOGIO_MS;
    expect(aplicarLote(estadoInicial(G), G, [marca("a", limite, 1, true)], hora).ok).toBe(true);
    expect(aplicarLote(estadoInicial(G), G, [marca("a", limite + 1, 1, true)], hora)).toEqual({ ok: false, erro: "relogio_invalido" });
  });

  it("operação malformada falha o lote inteiro", () => {
    expect(aplicarLote(estadoInicial(G), G, [marca("a", 1, 1, true), marca("", 1, 2, true)], hora)).toEqual({ ok: false, erro: "lote_invalido" });
    expect(aplicarLote(estadoInicial(G), G, [marca("a", 1, -1, true)], hora)).toEqual({ ok: false, erro: "lote_invalido" });
  });
});

describe("relógio e fila do aparelho", () => {
  it("calibra no ponto médio e mantém o instante monotônico", () => {
    expect(calibrar(10_000, 9_000, 9_400)).toBe(10_000 - 9_200);
    expect(momentoDaAcao(1000, 500, 0)).toBe(1500);
    expect(momentoDaAcao(1000, 500, 9000)).toBe(9000);
  });

  it("a sequência cresce e a fila só perde o que foi confirmado", () => {
    let f = filaVazia("pessoa-1", G);
    const a = enfileirar(f, (s) => marca("a", 1, s, true));
    f = enfileirar(a.fila, (s) => marca("b", 2, s, true)).fila;
    expect(f.itens.map((o) => o.sequencia)).toEqual([1, 2]);
    expect(proximoLote(f)).toHaveLength(2);
    f = removerEnviadas(f, new Set(["a"]));
    expect(f.itens.map((o) => o.id)).toEqual(["b"]);
  });

  it("fila não passa de conta nem de geração", () => {
    const f = filaVazia("pessoa-1", G);
    expect(validarFila(f, "pessoa-1", G)).toBe(f);
    expect(validarFila(f, "pessoa-2", G)).toBeNull();
    expect(validarFila(f, null, G)).toBeNull();
    expect(validarFila(f, "pessoa-1", "gen-2")).toBeNull();
  });

  it("retry: 1, 2, 5, 10 e no máximo 20 segundos, com jitter", () => {
    expect([0, 1, 2, 3, 4, 9].map((t) => esperaDeRetry(t, () => 0.5))).toEqual([1000, 2000, 5000, 10000, 20000, 20000]);
    expect(esperaDeRetry(4, () => 0)).toBe(16000);
    expect(esperaDeRetry(4, () => 0.999)).toBeLessThanOrEqual(20000);
  });
});
