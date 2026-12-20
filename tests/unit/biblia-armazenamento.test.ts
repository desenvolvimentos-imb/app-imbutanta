import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  concluirDownload,
  descartarRevisoesAntigas,
  entrarPessoal,
  gravarParte,
  gravarPreferenciaVisitante,
  iniciarDownload,
  lerParte,
  lerPessoal,
  lerPreferenciaVisitante,
  lerRegistro,
  limparPessoal,
  motivoDaFalha,
  registrarAcao,
  removerDaFila,
  trocarGeracao,
  type ArquivoEsperado,
} from "@/lib/biblia/armazenamento";
import type { Operacao } from "@/lib/biblia/fila";
import { criarBancoMemoria } from "./biblia-banco-memoria";

// Conteúdo 100% fictício: não é texto bíblico.
const digest = (s: string) => `sha256-${createHash("sha256").update(s).digest("hex")}`;
const PARTES = { "a.json": '{"u":"texto fictício um"}', "b.json": '{"u":"texto fictício dois"}' };
const arquivos = (): ArquivoEsperado[] => Object.entries(PARTES).map(([caminho, c]) => ({ caminho, bytes: new TextEncoder().encode(c).length, digest: digest(c) }));
const V = "teste-a";

describe("IndexedDB público: download atômico", () => {
  it("só fica pronto depois da conferência completa", async () => {
    const b = criarBancoMemoria();
    await iniciarDownload(b, V, "r1", { nome: "x" }, arquivos());
    await gravarParte(b, V, "r1", "a.json", PARTES["a.json"]);
    expect((await lerRegistro(b, V, "r1"))?.estado).toBe("baixando");
    expect(await concluirDownload(b, V, "r1")).toEqual({ ok: false, motivo: "indisponivel" }); // falta b.json
    expect((await lerRegistro(b, V, "r1"))?.estado).toBe("parcial");
    expect(await lerParte(b, V, "r1", "a.json")).toBeUndefined(); // parcial não serve leitura
    await gravarParte(b, V, "r1", "b.json", PARTES["b.json"]);
    expect(await concluirDownload(b, V, "r1")).toEqual({ ok: true });
    expect((await lerRegistro(b, V, "r1"))?.estado).toBe("pronto");
    expect(await lerParte(b, V, "r1", "b.json")).toBe(PARTES["b.json"]);
  });

  it("digest divergente: inválido, partes descartadas, nunca pronto", async () => {
    const b = criarBancoMemoria();
    await iniciarDownload(b, V, "r1", {}, arquivos());
    await gravarParte(b, V, "r1", "a.json", PARTES["a.json"]);
    await gravarParte(b, V, "r1", "b.json", '{"u":"adulterado!!!!!!!!!!!!!"}');
    expect(await concluirDownload(b, V, "r1")).toEqual({ ok: false, motivo: "integridade" });
    const reg = await lerRegistro(b, V, "r1");
    expect(reg?.estado).toBe("invalido");
    expect(await lerParte(b, V, "r1", "a.json")).toBeUndefined();
    expect([...b.lojas.get("partes")!.keys()]).toEqual([]);
  });

  it("parte fora do manifesto é recusada", async () => {
    const b = criarBancoMemoria();
    await iniciarDownload(b, V, "r1", {}, arquivos());
    expect(await gravarParte(b, V, "r1", "c.json", "x")).toEqual({ ok: false, motivo: "inexistente" });
  });

  it("quota ao gravar: estado parcial com motivo, retomável", async () => {
    const b = criarBancoMemoria();
    await iniciarDownload(b, V, "r1", {}, arquivos());
    b.falha.aoGravarEm = "partes";
    b.falha.erro = Object.assign(new Error("cheio"), { name: "QuotaExceededError" });
    expect(await gravarParte(b, V, "r1", "a.json", PARTES["a.json"])).toEqual({ ok: false, motivo: "quota" });
    const reg = await lerRegistro(b, V, "r1");
    expect(reg).toMatchObject({ estado: "parcial", motivo: "quota" });
    b.falha.aoGravarEm = undefined;
    await gravarParte(b, V, "r1", "a.json", PARTES["a.json"]);
    await gravarParte(b, V, "r1", "b.json", PARTES["b.json"]);
    expect((await concluirDownload(b, V, "r1")).ok).toBe(true);
  });

  it("outro erro é 'indisponivel'; revisão pronta não é rebaixada; revisões ficam separadas e as antigas são descartadas", async () => {
    expect(motivoDaFalha(new Error("x"))).toBe("indisponivel");
    expect(motivoDaFalha({ name: "QuotaExceededError" })).toBe("quota");
    const b = criarBancoMemoria();
    for (const r of ["r1", "r2"]) {
      await iniciarDownload(b, V, r, {}, arquivos());
      for (const [c, t] of Object.entries(PARTES)) await gravarParte(b, V, r, c, t);
      await concluirDownload(b, V, r);
    }
    await iniciarDownload(b, V, "r2", {}, arquivos());
    expect((await lerRegistro(b, V, "r2"))?.estado).toBe("pronto");
    await descartarRevisoesAntigas(b, V, "r2");
    expect(await lerRegistro(b, V, "r1")).toBeUndefined();
    expect(await lerParte(b, V, "r1", "a.json")).toBeUndefined();
    expect(await lerParte(b, V, "r2", "a.json")).toBe(PARTES["a.json"]);
  });

  it("preferência do visitante guarda só a versão", async () => {
    const b = criarBancoMemoria();
    await gravarPreferenciaVisitante(b, V);
    expect(await lerPreferenciaVisitante(b)).toBe(V);
    expect([...b.lojas.keys()].sort()).toEqual(["preferencia_visitante"]);
  });
});

const marca = (id: string, momento: number, marcada = true) => (sequencia: number): Operacao => ({
  id, tipo: "definir_marcacao", momento, sequencia, versao: V, livro: "livro-ficticio", capitulo: 1, versiculo: 2, marcada,
});

describe("IndexedDB pessoal", () => {
  it("visitante nunca ganha banco nem fila", async () => {
    const b = criarBancoMemoria();
    for (const p of [null, ""]) {
      expect(await entrarPessoal(b, p, "g1")).toEqual({ ok: false, erro: "visitante" });
      expect(await registrarAcao(b, p, "g1", marca("op-1", 1))).toEqual({ ok: false, erro: "visitante" });
    }
    expect(b.lojas.size).toBe(0);
  });

  it("ação grava estado e fila juntos, com sequência crescente", async () => {
    const b = criarBancoMemoria();
    await entrarPessoal(b, "p1", "g1");
    const r1 = await registrarAcao(b, "p1", "g1", marca("op-1", 10));
    const r2 = await registrarAcao(b, "p1", "g1", marca("op-2", 11, false));
    expect(r1.ok && r2.ok).toBe(true);
    const l = await lerPessoal(b, "p1", "g1");
    expect(l.ok && l.dados.fila.map((o) => [o.id, o.sequencia])).toEqual([["op-1", 1], ["op-2", 2]]);
    expect(l.ok && l.dados.estado.marcacoes.size).toBe(1);
    expect(l.ok && [...l.dados.estado.marcacoes.values()][0].marcada).toBe(false); // tombstone
  });

  it("falha de armazenamento não deixa efeito sem fila nem fila sem efeito", async () => {
    const b = criarBancoMemoria();
    await entrarPessoal(b, "p1", "g1");
    await registrarAcao(b, "p1", "g1", marca("op-1", 10));
    b.falha.aoGravarEm = "fila"; // a fila é gravada depois do estado
    b.falha.erro = Object.assign(new Error("cheio"), { name: "QuotaExceededError" });
    expect(await registrarAcao(b, "p1", "g1", marca("op-2", 11, false))).toEqual({ ok: false, erro: "quota" });
    b.falha.aoGravarEm = undefined;
    const l = await lerPessoal(b, "p1", "g1");
    expect(l.ok && l.dados.fila.map((o) => o.id)).toEqual(["op-1"]);
    expect(l.ok && [...l.dados.estado.marcacoes.values()][0].marcada).toBe(true); // estado de op-2 não ficou
    expect(l.ok && l.dados.proximaSequencia).toBe(2);
  });

  it("isolamento: outra pessoa ou outra geração zera tudo e não vê nada", async () => {
    const b = criarBancoMemoria();
    await entrarPessoal(b, "p1", "g1");
    await registrarAcao(b, "p1", "g1", marca("op-1", 10));
    expect(await lerPessoal(b, "p2", "g1")).toEqual({ ok: false, erro: "dono_divergente" });
    expect(await registrarAcao(b, "p2", "g1", marca("op-x", 20))).toEqual({ ok: false, erro: "dono_divergente" });
    expect(await removerDaFila(b, "p2", "g1", new Set(["op-1"]))).toEqual({ ok: false, erro: "dono_divergente" });
    const e = await entrarPessoal(b, "p2", "g1");
    expect(e.ok && e.reiniciado && e.dados.fila).toEqual([]);
    const volta = await entrarPessoal(b, "p1", "g1");
    expect(volta.ok && volta.dados.fila).toEqual([]); // a fila de p1 não sobreviveu à troca
    const mesmo = await entrarPessoal(b, "p1", "g1");
    expect(mesmo.ok && mesmo.reiniciado).toBe(false);
    const g2 = await entrarPessoal(b, "p1", "g2");
    expect(g2.ok && g2.reiniciado).toBe(true);
  });

  it("confirmação remove da fila só o que foi confirmado", async () => {
    const b = criarBancoMemoria();
    await entrarPessoal(b, "p1", "g1");
    await registrarAcao(b, "p1", "g1", marca("op-1", 10));
    await registrarAcao(b, "p1", "g1", marca("op-2", 11, false));
    await removerDaFila(b, "p1", "g1", new Set(["op-1"]));
    const l = await lerPessoal(b, "p1", "g1");
    expect(l.ok && l.dados.fila.map((o) => o.id)).toEqual(["op-2"]);
  });

  it("mudança de geração descarta fila e estado e adota o snapshot", async () => {
    const b = criarBancoMemoria();
    await entrarPessoal(b, "p1", "g1");
    await registrarAcao(b, "p1", "g1", marca("op-1", 10));
    await trocarGeracao(b, "p1", "g2");
    expect(await lerPessoal(b, "p1", "g1")).toEqual({ ok: false, erro: "dono_divergente" });
    const l = await lerPessoal(b, "p1", "g2");
    expect(l.ok && l.dados.fila).toEqual([]);
    expect(l.ok && l.dados.estado.marcacoes.size).toBe(0);
    expect(l.ok && l.dados.proximaSequencia).toBe(1);
  });

  it("saída da conta apaga tudo, mesmo com pendência", async () => {
    const b = criarBancoMemoria();
    await entrarPessoal(b, "p1", "g1");
    await registrarAcao(b, "p1", "g1", marca("op-1", 10));
    expect(await limparPessoal(b)).toEqual({ ok: true });
    expect(b.falha.apagado).toBe(true);
    expect(b.lojas.size).toBe(0);
  });

  it("falha ao abrir/gravar vira erro explícito, nunca sucesso", async () => {
    const b = criarBancoMemoria();
    b.falha.aoGravarEm = "dono";
    b.falha.erro = new Error("bloqueado");
    expect(await entrarPessoal(b, "p1", "g1")).toEqual({ ok: false, erro: "indisponivel" });
  });
});
