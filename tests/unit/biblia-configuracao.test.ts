import { describe, expect, it } from "vitest";
import {
  avaliarAceite,
  ColetaNaoLiberada,
  exigirAceite,
  lerAceite,
  PERSISTENCIA_PESSOAL_LIBERADA,
  podePersistir,
  VERSAO_ATUAL_DO_AVISO,
} from "@/lib/biblia/configuracao";

const aceito = { decisao: "aceito", versao_do_aviso: VERSAO_ATUAL_DO_AVISO, em: "2026-12-19T10:00:00Z" };

describe("guarda de aceite (B-02): fail-closed", () => {
  it("a trava de código está LIGADA, mas sem aceite ativo da versão atual nada persiste", () => {
    expect(PERSISTENCIA_PESSOAL_LIBERADA).toBe(true);
    expect(podePersistir(avaliarAceite(aceito))).toBe(true);
    expect(podePersistir(avaliarAceite(null))).toBe(false);
    expect(avaliarAceite(null).motivo).toBe("nao_decidido");
    expect(avaliarAceite({ ...aceito, versao_do_aviso: VERSAO_ATUAL_DO_AVISO + 1 }).motivo).toBe("aviso_desatualizado");
  });

  it("lerAceite sem leitor responde 'não aceitou' (fail-closed)", async () => {
    const e = await lerAceite();
    expect(podePersistir(e)).toBe(false);
  });

  it("com a trava ligada (só no teste), só o aceite da versão atual do aviso libera", () => {
    const op = { liberada: true };
    expect(avaliarAceite(aceito, op)).toEqual({ aceito: true, motivo: "aceito" });
    expect(avaliarAceite(null, op).motivo).toBe("nao_decidido");
    expect(avaliarAceite(undefined, op).aceito).toBe(false);
    expect(avaliarAceite({ ...aceito, decisao: "recusado" }, op).motivo).toBe("recusado");
    expect(avaliarAceite({ ...aceito, decisao: "retirado" }, op).motivo).toBe("retirado");
    expect(avaliarAceite({ ...aceito, versao_do_aviso: VERSAO_ATUAL_DO_AVISO + 1 }, op).motivo).toBe("aviso_desatualizado");
  });

  it("qualquer entrada estranha nega", () => {
    const op = { liberada: true };
    for (const x of ["aceito", 1, true, [], {}, { decisao: "talvez" }, { ...aceito, em: "ontem" }, { ...aceito, versao_do_aviso: "1" }, { ...aceito, versao_do_aviso: 1.5 }]) {
      expect(podePersistir(avaliarAceite(x, op))).toBe(false);
    }
    expect(avaliarAceite(aceito, { liberada: "sim" as unknown as boolean }).aceito).toBe(false);
  });

  it("exigirAceite lança coleta_nao_liberada sem aceite ativo", () => {
    expect(() => exigirAceite(null)).toThrow(ColetaNaoLiberada);
    expect(() => exigirAceite(undefined)).toThrow(ColetaNaoLiberada);
    expect(() => exigirAceite({ aceito: false, motivo: "recusado" })).toThrow(/aviso de finalidade/);
    expect(() => exigirAceite({ aceito: true, motivo: "recurso_desligado" })).toThrow(ColetaNaoLiberada);
    try {
      exigirAceite(avaliarAceite(null));
    } catch (e) {
      expect((e as ColetaNaoLiberada).codigo).toBe("coleta_nao_liberada");
    }
    expect(() => exigirAceite({ aceito: true, motivo: "aceito" })).not.toThrow();
  });

  describe("lerAceite com leitor (T065/T066)", () => {
    const aceito = { decisao: "aceito", versao_do_aviso: 1, em: "2026-12-19T10:00:00Z" };
    it("trava desligada (só em teste): nem chama o leitor", async () => {
      let chamou = false;
      const e = await lerAceite(async () => ((chamou = true), { data: aceito, error: null }), { liberada: false });
      expect(chamou).toBe(false);
      expect(e.aceito).toBe(false);
    });
    it("trava ligada: lê a decisão e libera só com aceite da versão atual", async () => {
      expect((await lerAceite(async () => ({ data: aceito, error: null }))).aceito).toBe(true);
    });
    it("trava ligada: aceito vale; recusado, erro e leitor que falha negam", async () => {
      const on = { liberada: true };
      expect((await lerAceite(async () => ({ data: aceito, error: null }), on)).aceito).toBe(true);
      expect((await lerAceite(async () => ({ data: { ...aceito, decisao: "recusado" }, error: null }), on)).aceito).toBe(false);
      expect((await lerAceite(async () => ({ data: aceito, error: new Error("x") }), on)).aceito).toBe(false);
      expect((await lerAceite(async () => { throw new Error("x"); }, on)).aceito).toBe(false);
      expect((await lerAceite(async () => ({ data: null, error: null }), on)).motivo).toBe("nao_decidido");
    });
  });
});
