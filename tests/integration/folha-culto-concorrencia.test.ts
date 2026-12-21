import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { idFolha, limparMatrizFolha, prepararMatrizFolha } from "../e2e/apoio/folha-culto";
import { entrarNaFolha } from "./apoio-folha-culto";

type Operacao = "salvar" | "publicar" | "copiar";
const destino = idFolha(51);
const origem = idFolha(52);

async function gravar(cliente: Awaited<ReturnType<typeof entrarNaFolha>>, operacao: Operacao, titulo: string, versao = 1) {
  if (operacao === "salvar") {
    return cliente.rpc("salvar_ordem_culto", { p_ocorrencia: destino, p_momentos: [{ titulo }], p_versao: versao });
  }
  if (operacao === "publicar") {
    return cliente.rpc("publicar_ordem_culto", { p_ocorrencia: destino, p_publicar: true, p_versao: versao });
  }
  return cliente.rpc("copiar_ordem_culto", { p_destino: destino, p_origem: origem, p_versao_destino: versao, p_substituir: true });
}

describe("concorrência das ordens pela API local", () => {
  beforeEach(prepararMatrizFolha);
  afterAll(limparMatrizFolha);

  it.each<[Operacao, Operacao]>([
    ["salvar", "salvar"], ["salvar", "publicar"], ["salvar", "copiar"], ["copiar", "copiar"],
  ])("serializa %s × %s na mesma versão", async (primeira, segunda) => {
    const [a, b] = await Promise.all([entrarNaFolha(9), entrarNaFolha(9)]);
    expect(await gravar(a, "salvar", "Inicial", 0)).toMatchObject({ error: null, data: 1 });
    expect(await a.rpc("salvar_ordem_culto", { p_ocorrencia: origem, p_versao: 0, p_momentos: [{ titulo: "Origem" }] }))
      .toMatchObject({ error: null, data: 1 });
    const resultados = await Promise.all([gravar(a, primeira, "Primeira"), gravar(b, segunda, "Segunda")]);
    expect(resultados.filter((r) => !r.error)).toEqual([expect.objectContaining({ data: 2 })]);
    expect(resultados.filter((r) => r.error)).toEqual([expect.objectContaining({ error: expect.objectContaining({ message: "conflito_versao" }) })]);

    const venceuPrimeira = !resultados[0].error;
    const vencedora = venceuPrimeira ? primeira : segunda;
    const titulo = vencedora === "copiar" ? "Origem" : vencedora === "publicar" ? "Inicial" : venceuPrimeira ? "Primeira" : "Segunda";
    expect(await a.rpc("ler_folha_culto", { p_ocorrencia: destino })).toMatchObject({
      error: null, data: {
        edicao: { versao: 2 },
        ordem: { situacao: vencedora === "publicar" ? "publicada" : "em_edicao", momentos: [expect.objectContaining({ titulo })] },
      },
    });
  });

  it("confirmação de cópia perde validade quando o destino muda", async () => {
    const [a, b] = await Promise.all([entrarNaFolha(9), entrarNaFolha(9)]);
    expect(await gravar(a, "salvar", "Destino original", 0)).toMatchObject({ error: null, data: 1 });
    expect(await a.rpc("salvar_ordem_culto", { p_ocorrencia: origem, p_versao: 0, p_momentos: [{ titulo: "Origem" }] }))
      .toMatchObject({ error: null, data: 1 });
    const { data, error } = await a.rpc("ler_folha_culto", { p_ocorrencia: destino });
    expect(error).toBeNull();
    expect(data.edicao.versao).toBe(1);
    expect(await gravar(b, "salvar", "Nova edição")).toMatchObject({ error: null, data: 2 });
    expect((await gravar(a, "copiar", "", data.edicao.versao)).error?.message).toBe("conflito_versao");
    expect(await a.rpc("ler_folha_culto", { p_ocorrencia: destino })).toMatchObject({
      error: null, data: { edicao: { versao: 2 }, ordem: { momentos: [expect.objectContaining({ titulo: "Nova edição" })] } },
    });
  });
});
