// T080 (006): exportar o conjunto de regras para o arquivo JSON. Só dados fictícios.
import { describe, expect, it } from "vitest";
import { arquivoEmTexto, exportarConjunto, NOME_DO_FORMATO, VERSAO_DO_FORMATO } from "@/lib/louvor/arquivo-regras";
import { regrasPadraoDoConjunto } from "@/lib/louvor/regras-padrao";

const NOMES_FICTICIOS = ["Zélia Quintana", "Ênio Valadares", "Família Exemplo", "Pessoa 01"];

describe("exportarConjunto", () => {
  it("tem o formato, a versão do formato e as 12 regras", () => {
    const a = exportarConjunto(regrasPadraoDoConjunto());
    expect(a.formato).toBe(NOME_DO_FORMATO);
    expect(a.formato).toBe("regras-escala-louvor");
    expect(a.versao_formato).toBe(VERSAO_DO_FORMATO);
    expect(a.versao_formato).toBe(1);
    expect(a.regras).toHaveLength(12);
  });

  it("cada regra tem exatamente os campos do contrato, e nada além", () => {
    for (const r of exportarConjunto(regrasPadraoDoConjunto()).regras) {
      expect(Object.keys(r).sort()).toEqual(["ativa", "classificacao", "codigo", "observacao", "ordem", "parametros", "tipo"]);
    }
    // Nada de campos internos do banco nem do app
    const texto = arquivoEmTexto(exportarConjunto(regrasPadraoDoConjunto()));
    expect(texto).not.toMatch(/essencial|revisao|versao_id|ministerio|perfil|pessoa_id/);
  });

  it("ordena por ordem e código", () => {
    const embaralhadas = [...regrasPadraoDoConjunto()].reverse();
    const codigos = exportarConjunto(embaralhadas).regras.map((r) => r.codigo);
    expect(codigos[0]).toBe("elegibilidade");
    expect(codigos[codigos.length - 1]).toBe("ordem_de_conflito");
    const empate = regrasPadraoDoConjunto().map((r) => ({ ...r, ordem: 1 }));
    expect(exportarConjunto(empate).regras.map((r) => r.codigo)).toEqual([...regrasPadraoDoConjunto().map((r) => r.codigo)].sort());
  });

  it("escreve os padrões de forma explícita (o arquivo nunca depende de padrão implícito)", () => {
    const antigas = regrasPadraoDoConjunto().map((r) => (r.codigo === "vocal3_complementar"
      ? { ...r, parametros: { escopo: "funcao", funcao: "Vocal 3", maximo_por_mes: 1, nao_ocupa_vagas: ["Vocal 1"], completa_composicao: false } } : r));
    const vocal3 = exportarConjunto(antigas).regras.find((r) => r.codigo === "vocal3_complementar")!;
    expect(vocal3.parametros).toMatchObject({ vaga_opcional: true, pode_ultrapassar_para: [] });
  });

  it("campos ocultos pela classificação saem com o valor padrão", () => {
    const pref = regrasPadraoDoConjunto().map((r) => (r.codigo === "vocal3_complementar" ? { ...r, classificacao: "preferencia" as const } : r));
    const vocal3 = exportarConjunto(pref).regras.find((r) => r.codigo === "vocal3_complementar")!;
    expect(vocal3.parametros.nao_ocupa_vagas).toEqual([]);
  });

  it("nenhum nome de pessoa aparece no arquivo", () => {
    const texto = arquivoEmTexto(exportarConjunto(regrasPadraoDoConjunto()));
    for (const nome of NOMES_FICTICIOS) for (const palavra of nome.split(" ")) expect(texto).not.toContain(palavra);
  });

  it("a observação do líder vai junto; o texto é JSON válido com recuo de 2 espaços", () => {
    const comNota = regrasPadraoDoConjunto().map((r) => (r.codigo === "limite_mensal" ? { ...r, observacao: "Evita sobrecarga." } : r));
    const texto = arquivoEmTexto(exportarConjunto(comNota));
    const lido = JSON.parse(texto) as ReturnType<typeof exportarConjunto>;
    expect(lido.regras.find((r) => r.codigo === "limite_mensal")!.observacao).toBe("Evita sobrecarga.");
    expect(texto).toMatch(/^\{\n  "formato"/);
    expect(texto.endsWith("}\n")).toBe(true);
  });
});
