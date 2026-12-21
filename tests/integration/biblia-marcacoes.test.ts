// 030 / T041: marcação de versículo pela API pública com sessão real: a mais recente vence (o relógio do aparelho decide a ordem), reenvio não duplica,
// desmarcar é uma operação (não apaga), a geração antiga não ressuscita e uma pessoa nunca grava na vez de outra. Pessoas FICTÍCIAS; nenhum texto bíblico.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { agora, aplicar, lerEstado, oficina, opMarcacao, uuid, type PessoaDeTeste } from "./biblia-ajuda";

const o = oficina();
const marcadas = async (p: PessoaDeTeste, g: string) => ((await lerEstado(p, g)).marcacoes as { versiculo: number; marcada: boolean }[]).filter((m) => m.marcada).map((m) => m.versiculo);

describe("Bíblia: marcações pela API", () => {
  let ana: PessoaDeTeste;
  let bia: PessoaDeTeste;
  let gAna = "";
  beforeAll(async () => {
    ana = await o.pessoa("Ana");
    bia = await o.pessoa("Bia");
    gAna = (await lerEstado(ana)).geracao;
  });
  afterAll(o.limpar);

  it("marca, e o mesmo lote reenviado é 'repetida' (sem duplicar)", async () => {
    const op = opMarcacao(true, agora(-5000), 1, 16);
    expect(await aplicar(ana, gAna, [op])).toEqual({ erro: null, resultados: ["aplicada"] });
    expect((await aplicar(ana, gAna, [op])).resultados).toEqual(["repetida"]);
    expect(await marcadas(ana, gAna)).toEqual([16]);
  });

  it("a operação mais recente vence, qualquer que seja a ordem de chegada (duas abas)", async () => {
    const antiga = opMarcacao(false, agora(-4000), 2, 16);
    const nova = opMarcacao(true, agora(-1000), 3, 17);
    const novaDesmarca = opMarcacao(false, agora(-500), 4, 17);
    // chega primeiro a mais nova, depois uma anterior a ela: a anterior é 'superada' e não desfaz nada
    expect((await aplicar(ana, gAna, [nova, novaDesmarca])).resultados).toEqual(["aplicada", "aplicada"]);
    expect((await aplicar(ana, gAna, [antiga])).resultados).toEqual(["aplicada"]); // mais recente que a marcação de 16 (-5000), então vale
    const atual = (await lerEstado(ana, gAna)).marcacoes as { versiculo: number; marcada: boolean }[];
    expect(atual.find((m) => m.versiculo === 17)?.marcada).toBe(false); // 17: a desmarcação mais recente venceu
    expect(atual.find((m) => m.versiculo === 16)?.marcada).toBe(false); // 16: `antiga` (desmarcar) é mais recente que a marcação de -5000
    const atrasada = opMarcacao(true, agora(-9000), 5, 16);
    expect((await aplicar(ana, gAna, [atrasada])).resultados).toEqual(["superada"]);
    expect(await marcadas(ana, gAna)).toEqual([]);
  });

  it("desmarcar não apaga a linha: a decisão continua registrada para os outros aparelhos", async () => {
    const todas = (await lerEstado(ana, gAna)).marcacoes as { versiculo: number; marcada: boolean }[];
    expect(todas.map((m) => m.versiculo).sort()).toEqual([16, 17]);
    expect(todas.every((m) => m.marcada === false)).toBe(true);
  });

  it("geração antiga não ressuscita: depois de apagar, a fila velha é recusada e nada volta", async () => {
    const velha = opMarcacao(true, agora(-100), 9, 20);
    expect((await ana.cliente.rpc("biblia_limpar_meus_dados")).error).toBeNull();
    const r = await aplicar(ana, gAna, [velha]);
    expect(r.erro).toContain("geracao_obsoleta");
    const novo = await lerEstado(ana);
    expect(novo.geracao).not.toBe(gAna);
    expect(novo.marcacoes).toEqual([]);
  });

  it("a geração de outra pessoa não grava nada para quem a usa", async () => {
    const gBia = (await lerEstado(bia)).geracao;
    const r = await aplicar(ana, gBia, [opMarcacao(true, agora(-100), 1, 5)]);
    expect(r.erro).toContain("geracao_obsoleta");
    expect(((await lerEstado(bia, gBia)).marcacoes as unknown[]).length).toBe(0);
  });

  it("lote inválido (tipo desconhecido, versículo que não existe) é recusado por inteiro", async () => {
    const g = (await lerEstado(ana)).geracao;
    expect((await aplicar(ana, g, [{ id: uuid(), tipo: "alternar", momento: agora(), sequencia: 1 }])).erro).toContain("lote_invalido");
    const inexistente = opMarcacao(true, agora(-50), 2, 999);
    expect((await aplicar(ana, g, [inexistente])).erro).not.toBeNull();
    expect(await marcadas(ana, g)).toEqual([]);
  });
});
