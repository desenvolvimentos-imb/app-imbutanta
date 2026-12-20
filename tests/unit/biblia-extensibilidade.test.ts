// FR-018: acrescentar uma terceira versão só por manifesto/pacote de fixtures, sem mudar código, e conferir leitura, janela e troca.
import { describe, expect, it } from "vitest";
import { criarCatalogo } from "@/lib/biblia/catalogo";
import { detectarReferencias } from "@/lib/biblia/referencias";
import { resolverReferencia, versoesComAlgum } from "@/lib/biblia/resolucao";
import { digestDe, validarPacote } from "../../scripts/biblia/validar-pacote";
import { capituloFicticio, ESTRUTURA_TESTE_A, ESTRUTURA_TESTE_B, ESTRUTURA_TESTE_C, indiceFicticio, manifestoFicticioBase, REVISAO_TESTE } from "../fixtures/biblia";

describe("extensibilidade por manifesto (FR-018)", () => {
  const duas = criarCatalogo([ESTRUTURA_TESTE_A, ESTRUTURA_TESTE_B]);
  const tres = criarCatalogo([ESTRUTURA_TESTE_A, ESTRUTURA_TESTE_B, ESTRUTURA_TESTE_C]);

  it("a terceira versão entra só pelos dados e aparece no catálogo", () => {
    expect(duas.versoes).toHaveLength(2);
    expect(tres.versoes).toEqual(["teste-a", "teste-b", "teste-c"]);
  });

  it("leitura: números do capítulo vêm da estrutura da nova versão", () => {
    expect(tres.numeros("teste-c", "joao", 3)).toHaveLength(10);
    expect(capituloFicticio(ESTRUTURA_TESTE_C, "joao", 3)!.unidades).toHaveLength(10);
  });

  it("janela: a mesma referência resolve na nova versão e a troca de versão funciona", () => {
    const o = detectarReferencias("Veja Jo 3.5", tres)[0];
    expect(o).toBeDefined();
    expect(resolverReferencia(o.referencia, "teste-c", tres).trechos[0].encontrados).toEqual([5]);
    expect(versoesComAlgum(o.referencia, tres)).toEqual(["teste-a", "teste-b", "teste-c"]);
    // faltas por versão: 3.15 não existe em C (só 1–10)
    const p = detectarReferencias("Jo 3.15", tres)[0].referencia;
    expect(resolverReferencia(p, "teste-c", tres).temAlgum).toBe(false);
    expect(versoesComAlgum(p, tres)).toEqual(["teste-a", "teste-b"]);
  });

  it("o pacote da terceira versão passa no validador sem alteração de código", () => {
    const arquivos = new Map<string, string>();
    const base = `teste-c/${REVISAO_TESTE}`;
    arquivos.set(`${base}/indice.json`, JSON.stringify(indiceFicticio(ESTRUTURA_TESTE_C)));
    arquivos.set(`${base}/livros/joao/3.json`, JSON.stringify(capituloFicticio(ESTRUTURA_TESTE_C, "joao", 3)));
    const lista = [...arquivos].map(([caminho, c]) => ({ caminho, bytes: Buffer.byteLength(c), digest: digestDe(c) }));
    const manifesto = { ...manifestoFicticioBase("teste-c"), arquivos: lista, bytes_totais: lista.reduce((s, a) => s + a.bytes, 0) };
    expect(validarPacote(manifesto, (c) => arquivos.get(c), { permitirTeste: true })).toEqual([]);
  });
});
