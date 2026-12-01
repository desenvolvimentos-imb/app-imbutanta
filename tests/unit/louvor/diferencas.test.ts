// T020 (006): diferenças entre dois conjuntos de regras, em texto legível. Só dados fictícios.
import { describe, expect, it } from "vitest";
import { compararConjuntos, contarDiferencas, haMudancas } from "@/lib/louvor/diferencas";
import { regrasPadraoDoConjunto } from "@/lib/louvor/regras-padrao";
import type { RegraDoConjunto } from "@/lib/louvor/tipos";

const base = () => regrasPadraoDoConjunto();
const trocar = (codigo: string, mudanca: (r: RegraDoConjunto) => RegraDoConjunto) => base().map((r) => (r.codigo === codigo ? mudanca(r) : r));
const achar = (diferencas: ReturnType<typeof compararConjuntos>, codigo: string) => diferencas.find((d) => d.codigo === codigo)!;

describe("compararConjuntos", () => {
  it("conjuntos iguais: tudo inalterado", () => {
    const d = compararConjuntos(base(), base());
    expect(d).toHaveLength(12);
    expect(haMudancas(d)).toBe(false);
    expect(contarDiferencas(d).inalterada).toBe(12);
  });

  it("parâmetro alterado, em texto legível, sem JSON cru", () => {
    const d = achar(compararConjuntos(base(), trocar("limite_mensal", (r) => ({ ...r, parametros: { ...r.parametros, preferido: 3 } }))), "limite_mensal");
    expect(d.situacao).toBe("alterada");
    expect(d.titulo).toBe("Limite de participações por pessoa");
    expect(d.mudancas).toEqual(["limite de participações por pessoa no mês: de 2 para 3"]);
  });

  it("classificação, ordem e observação alteradas", () => {
    const d = achar(compararConjuntos(base(), trocar("limite_mensal", (r) => ({ ...r, classificacao: "obrigatoria", ordem: 20, observacao: "Evita sobrecarga." }))), "limite_mensal");
    expect(d.situacao).toBe("alterada");
    expect(d.mudancas).toContain("classificação: de preferência para obrigatória");
    expect(d.mudancas).toContain("posição na lista: de 6 para 20");
    expect(d.mudancas).toContain("observação: sem observação para “Evita sobrecarga.”");
  });

  it("listas e sim/não são formatados pelo catálogo (rótulos, não valores internos)", () => {
    const d = achar(compararConjuntos(base(), trocar("limite_mensal", (r) => ({ ...r, parametros: { ...r.parametros, pode_ultrapassar_para: ["vaga_principal"] } }))), "limite_mensal");
    expect(d.mudancas).toEqual(["pode passar do limite para: de Preencher vagas principais, Garantir ao menos uma pessoa no Áudio para Preencher vagas principais"]);
    const a = achar(compararConjuntos(base(), trocar("audio_duas_pessoas", (r) => ({ ...r, parametros: { ...r.parametros, nao_ultrapassar_limite_para_segunda: false } }))), "audio_duas_pessoas");
    expect(a.mudancas).toEqual(["não passar do limite só para a segunda vaga: de sim para não"]);
  });

  it("regra criada, ativada e desativada", () => {
    const nova: RegraDoConjunto = {
      codigo: "limite_funcao_1", tipo: "limite_participacoes", classificacao: "obrigatoria", ordem: 13, ativa: true, essencial: false, observacao: null, revisao: 1,
      parametros: { escopo: "funcao", funcao: "Áudio", maximo_por_mes: 2, nao_ocupa_vagas: [], completa_composicao: false, vaga_opcional: false, pode_ultrapassar_para: [] },
    };
    const criada = achar(compararConjuntos(base(), [...base(), nova]), "limite_funcao_1");
    expect(criada).toMatchObject({ situacao: "criada", titulo: "Limite de participações por função (Áudio)", consequencia: null });
    const desativada = achar(compararConjuntos(base(), trocar("afinidade_familiar", (r) => ({ ...r, ativa: false }))), "afinidade_familiar");
    expect(desativada.situacao).toBe("desativada");
    expect(desativada.consequencia).toBeNull(); // era preferência
    const reativada = achar(compararConjuntos(trocar("afinidade_familiar", (r) => ({ ...r, ativa: false })), base()), "afinidade_familiar");
    expect(reativada.situacao).toBe("ativada");
  });

  it("regra ausente no novo conjunto aparece como desativada, não some", () => {
    const sem = base().filter((r) => r.codigo !== "afinidade_familiar");
    const d = compararConjuntos(base(), sem);
    expect(d).toHaveLength(12);
    expect(d[d.length - 1]).toMatchObject({ codigo: "afinidade_familiar", situacao: "desativada" });
    expect(d[d.length - 1].mudancas[0]).toMatch(/não está no novo conjunto e foi desativada/);
    // Já desativada na base e ausente no novo: inalterada
    const base2 = trocar("afinidade_familiar", (r) => ({ ...r, ativa: false }));
    expect(achar(compararConjuntos(base2, sem), "afinidade_familiar").situacao).toBe("inalterada");
  });

  it("consequência quando uma obrigatória é desativada ou afrouxada", () => {
    const desativada = achar(compararConjuntos(base(), trocar("vocal3_complementar", (r) => ({ ...r, ativa: false }))), "vocal3_complementar");
    expect(desativada.situacao).toBe("desativada");
    expect(desativada.consequencia).toMatch(/Vocal 3 como função poderá ser escalada mais de uma vez por mês/);
    const ausente = achar(compararConjuntos(base(), base().filter((r) => r.codigo !== "vocal3_complementar")), "vocal3_complementar");
    expect(ausente.consequencia).toMatch(/poderá ser escalada mais de uma vez por mês/);
    const afrouxada = achar(compararConjuntos(base(), trocar("uma_funcao_por_culto", (r) => ({ ...r, parametros: { ...r.parametros, maximo_vagas_por_culto: 2 } }))), "uma_funcao_por_culto");
    expect(afrouxada.consequencia).toMatch(/duas vagas ou mais no mesmo culto/);
    const endurecida = achar(compararConjuntos(base(), trocar("vocal3_complementar", (r) => ({ ...r, parametros: { ...r.parametros, maximo_por_mes: 0 } }))), "vocal3_complementar");
    expect(endurecida.consequencia).toBeNull();
  });

  it("a mudança de classificação esconde campos que só valem na outra classificação, sem listá-los como mudança", () => {
    const d = achar(compararConjuntos(base(), trocar("limite_mensal", (r) => ({ ...r, classificacao: "obrigatoria", parametros: { ...r.parametros, pode_ultrapassar_para: [] } }))), "limite_mensal");
    expect(d.mudancas).toEqual(["classificação: de preferência para obrigatória"]);
  });

  it("nenhuma mensagem traz JSON cru", () => {
    const novo = trocar("composicao_vocal", (r) => ({ ...r, parametros: { ...r.parametros, vagas: ["Vocal 1", "Vocal 2"], feminino: 1, masculino: 1 } }));
    for (const d of compararConjuntos(base(), novo)) for (const m of d.mudancas) expect(m).not.toMatch(/[{}\[\]"]/);
  });
});
