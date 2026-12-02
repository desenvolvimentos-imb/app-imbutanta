// T019 (006): validação de um conjunto de regras. Um teste por linha da tabela de verificações de
// data-model.md, conferindo a mensagem em português, a regra e o campo. Só dados fictícios.
import { describe, expect, it } from "vitest";
import { type ContextoDeValidacao, validarConjunto, validarRegra } from "@/lib/louvor/conjunto-regras";
import { CODIGOS_ESSENCIAIS_PADRAO, regrasPadraoDoConjunto } from "@/lib/louvor/regras-padrao";
import type { RegraDoConjunto } from "@/lib/louvor/tipos";

const FUNCOES = ["Áudio", "Ministro de Louvor", "Vocal", "Vocal 3", "Teclado", "Bateria", "Baixo", "Guitarra", "Violão"].map((nome) => ({ nome, ativa: true }));
const CONTEXTO: ContextoDeValidacao = { funcoes: FUNCOES, nomesDePessoas: ["Zélia Quintana", "Ênio Valadares"] };

const conjunto = () => regrasPadraoDoConjunto();
const trocar = (codigo: string, mudanca: Partial<RegraDoConjunto> | ((r: RegraDoConjunto) => RegraDoConjunto)): RegraDoConjunto[] =>
  conjunto().map((r) => (r.codigo === codigo ? (typeof mudanca === "function" ? mudanca(r) : { ...r, ...mudanca }) : r));
const parametros = (codigo: string, p: Record<string, unknown>) =>
  trocar(codigo, (r) => ({ ...r, parametros: { ...r.parametros, ...p } }));
const mensagens = (regras: RegraDoConjunto[], contexto = CONTEXTO) => validarConjunto(regras, contexto).map((e) => e.mensagem);

describe("validarConjunto", () => {
  it("o conjunto padrão não tem erros", () => {
    expect(validarConjunto(conjunto(), CONTEXTO)).toEqual([]);
  });

  it("limite de participações negativo: aponta a regra e o campo", () => {
    const erros = validarConjunto(parametros("limite_mensal", { preferido: -1 }), CONTEXTO);
    expect(erros).toEqual([{
      codigo: "limite_mensal", campo: "Limite de participações por pessoa no mês",
      mensagem: "Regra “limite_mensal”, campo “Limite de participações por pessoa no mês”: informe um número de 0 a 10.",
    }]);
    expect(mensagens(parametros("limite_mensal", { preferido: 11 }))[0]).toMatch(/de 0 a 10/);
    expect(mensagens(parametros("limite_mensal", { preferido: 1.5 }))[0]).toMatch(/de 0 a 10/);
    expect(mensagens(parametros("limite_mensal", { preferido: "dois" }))[0]).toMatch(/de 0 a 10/);
  });

  it("função inexistente ou desativada no ministério", () => {
    const sem = mensagens(parametros("vocal3_complementar", { funcao: "Contrabaixo" }));
    expect(sem).toContain("Regra “vocal3_complementar”, campo “Função”: a função “Contrabaixo” não existe neste ministério.");
    const desativada = { ...CONTEXTO, funcoes: FUNCOES.map((f) => (f.nome === "Vocal 3" ? { ...f, ativa: false } : f)) };
    expect(mensagens(conjunto(), desativada)[0]).toMatch(/está desativada neste ministério/);
    // A comparação ignora acento e caixa
    expect(validarConjunto(parametros("audio_duas_pessoas", { funcao: "audio" }), CONTEXTO)).toEqual([]);
  });

  it("vaga que não existe no modelo de escala", () => {
    expect(mensagens(parametros("composicao_vocal", { vagas: ["Ministro de Louvor", "Vocal 1", "Vocal 4"] })))
      .toContain("Regra “composicao_vocal”, campo “Vagas do grupo vocal”: “Vocal 4” não é uma vaga das escalas do Louvor.");
  });

  it("composição que não soma as vagas, e menos de duas vagas", () => {
    expect(mensagens(parametros("composicao_vocal", { feminino: 2, masculino: 2 })))
      .toContain("Regra “composicao_vocal”, campo “Vocais masculinos”: a composição deve somar 3 vagas (hoje soma 4).");
    expect(mensagens(parametros("composicao_vocal", { vagas: ["Vocal 1"], feminino: 1, masculino: 0 }))
      .some((m) => /pelo menos duas vagas/.test(m))).toBe(true);
    expect(validarConjunto(parametros("composicao_vocal", { feminino: 1, masculino: 2 }), CONTEXTO)).toEqual([]);
  });

  it("Áudio com mínimo maior que o desejado", () => {
    expect(mensagens(parametros("audio_duas_pessoas", { desejado: 1, minimo: 2 })))
      .toContain("Regra “audio_duas_pessoas”, campo “Pessoas no mínimo”: o mínimo de pessoas não pode ser maior que o desejado.");
  });

  it("ordem de conflito repetida, sem 'obrigatorias' primeiro ou incompleta", () => {
    const ordem = (o: string[]) => mensagens(parametros("ordem_de_conflito", { ordem: o }));
    expect(ordem(["obrigatorias", "vagas_principais", "vagas_principais", "limite_e_equilibrio", "audio_segunda_vaga", "afinidade_familiar"])[0])
      .toMatch(/repete “vagas_principais”/);
    expect(ordem(["vagas_principais", "obrigatorias", "audio_minimo", "limite_e_equilibrio", "audio_segunda_vaga", "afinidade_familiar"])[0])
      .toMatch(/“regras obrigatórias” deve ficar sempre em primeiro/);
    expect(ordem(["obrigatorias", "vagas_principais"])[0]).toMatch(/todas as prioridades, cada uma uma vez/);
    expect(ordem(["obrigatorias", "audio_minimo", "vagas_principais", "limite_e_equilibrio", "afinidade_familiar", "audio_segunda_vaga"])).toEqual([]);
  });

  it("essencial desativada ou ausente", () => {
    expect(mensagens(trocar("elegibilidade", { ativa: false })))
      .toContain("Regra “elegibilidade”: esta regra é essencial (“Quem pode ser escalada”) e não pode ser desativada.");
    const semElegibilidade = conjunto().filter((r) => r.codigo !== "elegibilidade");
    expect(mensagens(semElegibilidade)).toContain("A regra essencial “Quem pode ser escalada” não está no conjunto.");
    for (const codigo of CODIGOS_ESSENCIAIS_PADRAO) expect(validarConjunto(trocar(codigo, { ativa: false }), CONTEXTO).length, codigo).toBeGreaterThan(0);
  });

  it("duas regras ativas da mesma chave quando o tipo admite uma só", () => {
    const duplicada: RegraDoConjunto = { ...conjunto().find((r) => r.codigo === "afinidade_familiar")!, codigo: "afinidade_2", ordem: 13 };
    expect(mensagens([...conjunto(), duplicada])).toContain("Regra “afinidade_2”: já existe uma regra ativa de “Afinidade familiar” (“afinidade_familiar”). Edite a existente.");
    // A desativada não conta
    expect(validarConjunto([...conjunto(), { ...duplicada, ativa: false }], CONTEXTO)).toEqual([]);
  });

  it("dois limites ativos para a mesma função; limites para funções diferentes são aceitos", () => {
    const outro = (codigo: string, funcao: string): RegraDoConjunto => ({
      ...conjunto().find((r) => r.codigo === "vocal3_complementar")!, codigo, funcao: undefined, ordem: 13, nao_ocupa_vagas: undefined,
      parametros: { escopo: "funcao", funcao, maximo_por_mes: 2, nao_ocupa_vagas: [], completa_composicao: false, vaga_opcional: false, pode_ultrapassar_para: [] },
    } as unknown as RegraDoConjunto);
    expect(mensagens([...conjunto(), outro("limite_funcao_1", "Vocal 3")]).some((m) => /já existe um limite de participações para a função “Vocal 3”/.test(m))).toBe(true);
    expect(validarConjunto([...conjunto(), outro("limite_funcao_1", "Áudio")], CONTEXTO)).toEqual([]);
  });

  it("código inválido ou repetido", () => {
    expect(mensagens(trocar("limite_mensal", { codigo: "Limite 2" }))[0]).toMatch(/O código “Limite 2” é inválido: use letras minúsculas, números e sublinhado/);
    const copia = { ...conjunto()[0], ordem: 99 };
    expect(mensagens([...conjunto(), copia])).toContain("O código “elegibilidade” aparece duas vezes.");
  });

  it("observação com nome de participante, ou grande demais", () => {
    expect(mensagens(trocar("limite_mensal", { observacao: "Pedido da Zélia" })))
      .toContain("Regra “limite_mensal”, campo “Observação”: cita o nome de um participante. Remova-o: as regras não podem trazer nomes de pessoas.");
    expect(mensagens(trocar("limite_mensal", { observacao: "x".repeat(501) }))[0]).toMatch(/mais de 500 caracteres/);
    expect(validarConjunto(trocar("limite_mensal", { observacao: "Evita sobrecarregar quem já serviu duas vezes." }), CONTEXTO)).toEqual([]);
  });

  it("mais de 60 regras", () => {
    const base = conjunto();
    const muitas = [...base, ...Array.from({ length: 50 }, (_, i): RegraDoConjunto => ({ ...base[10], codigo: `afinidade_${i + 2}`, ativa: false, ordem: 20 + i }))];
    expect(mensagens(muitas)).toContain("O conjunto tem regras demais (máximo 60).");
  });

  it("classificação não permitida para o tipo", () => {
    expect(mensagens(trocar("composicao_vocal", { classificacao: "preferencia" })))
      .toContain("Regra “composicao_vocal”, campo “Classificação”: esta regra é sempre obrigatória e a classificação não pode ser trocada.");
    expect(mensagens(trocar("afinidade_familiar", { classificacao: "obrigatoria" }))[0]).toMatch(/sempre uma preferência/);
    // Limites aceitam as duas
    expect(validarConjunto(trocar("limite_mensal", { classificacao: "obrigatoria" }), CONTEXTO)).toEqual([]);
    expect(validarConjunto(trocar("vocal3_complementar", { classificacao: "preferencia" }), CONTEXTO)).toEqual([]);
  });

  it("tipo desconhecido explica que exige desenvolvimento; campo desconhecido e fixo alterado são recusados", () => {
    const desconhecida = { ...conjunto()[0], codigo: "agenda_1", tipo: "agenda", parametros: {} } as unknown as RegraDoConjunto;
    expect(mensagens([...conjunto(), desconhecida])).toContain("Regra “agenda_1”: o tipo da regra não é conhecido. Um tipo novo de regra exige desenvolvimento do aplicativo e não pode ser criado por aqui.");
    expect(mensagens(parametros("limite_mensal", { idade: 3 }))).toContain("Regra “limite_mensal”: o campo “idade” não existe nesta regra.");
    expect(mensagens(parametros("uma_funcao_por_culto", { conta_uma_participacao: false }))[0]).toMatch(/não pode ser alterado/);
  });

  it("campos ocultos pela classificação são ignorados na validação", () => {
    // Limite mensal obrigatório com `pode_ultrapassar_para` fora do formato: o campo está oculto, não vale
    const r = trocar("limite_mensal", (x) => ({ ...x, classificacao: "obrigatoria", parametros: { ...x.parametros, pode_ultrapassar_para: ["inventado"] } }));
    expect(validarConjunto(r, CONTEXTO)).toEqual([]);
  });
});

describe("validarRegra", () => {
  it("valida uma regra isolada", () => {
    const r = conjunto().find((x) => x.codigo === "limite_mensal")!;
    expect(validarRegra(r, CONTEXTO)).toEqual([]);
    expect(validarRegra({ ...r, parametros: { ...r.parametros, preferido: 99 } }, CONTEXTO)).toHaveLength(1);
  });
});
