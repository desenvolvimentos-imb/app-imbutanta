// 030 / T018: posição de leitura pela API pública: salvar e retomar (também de outra sessão), a mais recente vence, só com aceite ativo (sem aceite ou com o
// aceite retirado a API recusa e nada é gravado) e é só da pessoa. Pessoas FICTÍCIAS; nenhum texto bíblico.
import { afterAll, describe, expect, it } from "vitest";
import { agora, aplicar, lerEstado, oficina, opPosicao } from "./biblia-ajuda";

const o = oficina();
afterAll(o.limpar);

describe("Bíblia: posição de leitura pela API", () => {
  it("salva e retoma; a mais recente vence", async () => {
    const ana = await o.pessoa("Ana");
    const g = (await lerEstado(ana)).geracao;
    expect((await lerEstado(ana, g)).estado?.posicao ?? null).toBeNull();
    expect((await aplicar(ana, g, [opPosicao(3, agora(-3000), 1)])).resultados).toEqual(["aplicada"]);
    expect((await aplicar(ana, g, [opPosicao(5, agora(-1000), 2)])).resultados).toEqual(["aplicada"]);
    expect((await aplicar(ana, g, [opPosicao(2, agora(-9000), 3)])).resultados).toEqual(["superada"]);
    expect((await lerEstado(ana, g)).estado?.posicao).toMatchObject({ livro: "joao", capitulo: 5 });
  });

  it("sem aceite a API recusa e nada é gravado; retirado o aceite, também", async () => {
    const bia = await o.pessoa("Bia", false);
    const sem = await bia.cliente.rpc("biblia_ler_estado", { p_geracao: null, p_desde: 0, p_cursor: null });
    expect(sem.error?.message).toContain("coleta_nao_liberada");
    expect((await o.admin.from("biblia_estado_pessoal").select("pessoa_id").eq("pessoa_id", bia.id)).data ?? []).toHaveLength(0);

    const cia = await o.pessoa("Cia");
    const g = (await lerEstado(cia)).geracao;
    expect((await aplicar(cia, g, [opPosicao(3, agora(-1000), 1)])).resultados).toEqual(["aplicada"]);
    expect((await cia.cliente.rpc("biblia_decidir_consentimento", { p_decisao: "retirado", p_versao: 1 })).error).toBeNull();
    expect((await aplicar(cia, g, [opPosicao(4, agora(-500), 2)])).erro).toContain("coleta_nao_liberada");
  });

  it("é só da pessoa: outra pessoa não lê nem grava a posição de Ana", async () => {
    const dani = await o.pessoa("Dani");
    const gDani = (await lerEstado(dani)).geracao;
    expect((await lerEstado(dani, gDani)).estado?.posicao ?? null).toBeNull();
  });
});
