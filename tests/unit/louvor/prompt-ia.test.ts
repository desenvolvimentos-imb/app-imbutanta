// T081 (006): o prompt para a IA externa, montado do catálogo. Só dados fictícios.
import { describe, expect, it } from "vitest";
import { exportarConjunto } from "@/lib/louvor/arquivo-regras";
import { MARCADOR_DO_PEDIDO, montarPrompt } from "@/lib/louvor/prompt-ia";
import { regrasPadraoDoConjunto } from "@/lib/louvor/regras-padrao";
import { CATALOGO } from "@/lib/louvor/tipos-regra";

const arquivo = exportarConjunto(regrasPadraoDoConjunto());
const prompt = montarPrompt(arquivo, ["Áudio", "Vocal 3", "Teclado"]);

describe("montarPrompt", () => {
  it("explica o contexto e as instruções, em português", () => {
    expect(prompt).toMatch(/ministério de louvor de uma igreja/);
    expect(prompt).toMatch(/Altere \*\*apenas\*\* o que eu pedir/);
    expect(prompt).toMatch(/Mantenha os códigos/);
    expect(prompt).toMatch(/Não invente tipos/);
    expect(prompt).toMatch(/Não inclua nomes/);
    expect(prompt).toMatch(/arquivo completo/);
    expect(prompt).toMatch(/apenas o JSON/);
    expect(prompt).toMatch(/Não desative nem remova/);
  });

  it("descreve o formato do arquivo", () => {
    for (const campo of ["codigo", "tipo", "classificacao", "parametros", "ordem", "ativa", "observacao"]) expect(prompt).toContain(`"${campo}"`);
    expect(prompt).toContain('"regras-escala-louvor"');
    expect(prompt).toMatch(/versao_formato/);
  });

  it("cita TODOS os tipos do catálogo (título, parâmetros e exemplo) e nenhum que não esteja nele", () => {
    for (const d of CATALOGO) {
      expect(prompt, d.chave).toContain(`### ${d.titulo}`);
      for (const c of d.campos) expect(prompt, `${d.chave}.${c.nome}`).toContain(`"${c.nome}"`);
    }
    const titulos = [...prompt.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
    expect(titulos).toEqual(CATALOGO.map((d) => d.titulo));
    // Os tipos que o catálogo declara (e só eles) aparecem como "tipo"
    const tipos = new Set([...prompt.matchAll(/^- tipo: "(\w+)"/gm)].map((m) => m[1]));
    expect(tipos).toEqual(new Set(CATALOGO.map((d) => d.tipo)));
  });

  it("marca as essenciais e o que admite várias regras", () => {
    expect(prompt).toMatch(/Regra ESSENCIAL: nunca a desative nem a remova/);
    expect(prompt).toMatch(/Pode haver várias regras deste tipo \(uma por função\)/);
    expect(prompt).toMatch(/Só pode existir UMA regra ativa deste tipo/);
  });

  it("traz o arquivo atual, as vagas, as funções e o marcador do pedido no fim", () => {
    expect(prompt).toContain(JSON.stringify(arquivo, null, 2));
    expect(prompt).toMatch(/Vagas das escalas .*Áudio 1, Áudio 2, Ministro de Louvor, Vocal 1/);
    expect(prompt).toMatch(/Funções cadastradas no ministério .*Áudio, Vocal 3, Teclado/);
    expect(MARCADOR_DO_PEDIDO).toBe(">>> ESCREVA AQUI O QUE VOCÊ QUER MUDAR <<<");
    expect(prompt.trimEnd().endsWith(MARCADOR_DO_PEDIDO)).toBe(true);
  });

  it("nenhum nome fictício de pessoa aparece", () => {
    const completo = montarPrompt(arquivo);
    for (const palavra of ["Zélia", "Ênio", "Quintana", "Valadares"]) expect(completo).not.toContain(palavra);
  });

  it("sem lista de funções, a linha das funções não aparece", () => {
    expect(montarPrompt(arquivo)).not.toMatch(/Funções cadastradas no ministério/);
  });
});
