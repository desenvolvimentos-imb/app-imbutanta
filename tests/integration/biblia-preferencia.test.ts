// 030 / T048: versão padrão da conta pela API pública: sem escolha não há preferência (o app usa a BLIVRE), a escolha persiste entre sessões, a mais
// recente vence, é só da pessoa e some quando ela apaga os dados da Bíblia. A troca temporária na janela NÃO chega aqui (não grava; ver unitário).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { agora, aplicar, lerEstado, oficina, opPreferencia, VERSAO, type PessoaDeTeste } from "./biblia-ajuda";

const o = oficina();
const padrao = async (p: PessoaDeTeste, g: string) => (await lerEstado(p, g)).estado?.versao_padrao ?? null;

describe("Bíblia: versão padrão pela API", () => {
  let ana: PessoaDeTeste;
  let bia: PessoaDeTeste;
  let gAna = "";
  beforeAll(async () => {
    ana = await o.pessoa("Ana");
    bia = await o.pessoa("Bia");
    gAna = (await lerEstado(ana)).geracao;
  });
  afterAll(o.limpar);

  it("sem escolha não há versão padrão gravada", async () => {
    expect(await padrao(ana, gAna)).toBeNull();
  });

  it("a escolha persiste entre sessões (outro login da mesma pessoa lê o mesmo)", async () => {
    expect(await aplicar(ana, gAna, [opPreferencia(VERSAO, agora(-3000), 1)])).toEqual({ erro: null, resultados: ["aplicada"] });
    const { createClient } = await import("@supabase/supabase-js");
    const { configLocal, opcoes } = await import("./biblia-ajuda");
    const cfg = configLocal();
    const outraSessao = createClient(cfg.url, cfg.anon, opcoes);
    const email = (await ana.cliente.auth.getUser()).data.user!.email!;
    expect((await outraSessao.auth.signInWithPassword({ email, password: "Senha1234" })).error).toBeNull();
    const r = await outraSessao.rpc("biblia_ler_estado", { p_geracao: null, p_desde: 0, p_cursor: null });
    expect((r.data as { estado: { versao_padrao: string } }).estado.versao_padrao).toBe(VERSAO);
  });

  it("a mais recente vence e uma anterior chegando depois é 'superada'", async () => {
    expect((await aplicar(ana, gAna, [opPreferencia(VERSAO, agora(-1000), 2)])).resultados).toEqual(["aplicada"]);
    expect((await aplicar(ana, gAna, [opPreferencia("versao-que-nao-existe", agora(-8000), 3)])).erro).not.toBeNull(); // versão fora do catálogo é recusada
    expect((await aplicar(ana, gAna, [opPreferencia(VERSAO, agora(-9000), 4)])).resultados).toEqual(["superada"]);
    expect(await padrao(ana, gAna)).toBe(VERSAO);
  });

  it("é só da pessoa: outra pessoa não herda nem altera", async () => {
    const gBia = (await lerEstado(bia)).geracao;
    expect(await padrao(bia, gBia)).toBeNull();
    expect((await aplicar(bia, gAna, [opPreferencia(VERSAO, agora(-100), 1)])).erro).toContain("geracao_obsoleta");
    expect(await padrao(bia, gBia)).toBeNull();
  });

  it("apagar os dados da Bíblia apaga a preferência", async () => {
    expect((await ana.cliente.rpc("biblia_limpar_meus_dados")).error).toBeNull();
    const novo = await lerEstado(ana);
    expect(novo.estado?.versao_padrao ?? null).toBeNull();
  });
});
