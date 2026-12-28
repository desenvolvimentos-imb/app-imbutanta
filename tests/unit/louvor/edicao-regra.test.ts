// T036 e T074 (006): preparar o salvamento e a criação de uma regra. Valida pelo catálogo, pede confirmação
// de consequência ao desativar/afrouxar uma obrigatória, recusa essencial desativada e nome na observação.
import { describe, expect, it } from "vitest";
import { prepararCriacao, prepararSalvamento, tiposParaNovaRegra, type ContextoDeEdicao, type EntradaDeRegra } from "@/lib/louvor/edicao-regra";
import { regrasPadraoDoConjunto } from "@/lib/louvor/regras-padrao";
import type { RegraDoConjunto } from "@/lib/louvor/tipos";

const FUNCOES = ["Áudio", "Ministro de Louvor", "Vocal", "Vocal 3", "Teclado", "Bateria", "Baixo", "Guitarra", "Violão"].map((nome) => ({ nome, ativa: true }));
const contexto = (conjunto = regrasPadraoDoConjunto()): ContextoDeEdicao => ({ funcoes: FUNCOES, nomesDePessoas: ["Zélia Quintana"], conjunto });
const regra = (codigo: string) => regrasPadraoDoConjunto().find((r) => r.codigo === codigo)!;
const entradaDe = (r: RegraDoConjunto, mudanca: Partial<EntradaDeRegra> = {}): EntradaDeRegra =>
  ({ classificacao: r.classificacao, parametros: { ...r.parametros }, ativa: r.ativa, observacao: r.observacao, ...mudanca });

describe("prepararSalvamento", () => {
  it("sem mudanças problemáticas: devolve a regra normalizada e não pede confirmação", () => {
    const r = regra("limite_mensal");
    const p = prepararSalvamento(r, entradaDe(r, { parametros: { ...r.parametros, preferido: 3 } }), contexto());
    expect(p.ok).toBe(true);
    if (p.ok) {
      expect(p.confirmacaoNecessaria).toBeNull();
      expect(p.regra.parametros.preferido).toBe(3);
    }
  });

  it("erros por campo em português (limite negativo, função inexistente)", () => {
    const r = regra("limite_mensal");
    const p = prepararSalvamento(r, entradaDe(r, { parametros: { ...r.parametros, preferido: -2 } }), contexto());
    expect(p).toMatchObject({ ok: false, erros: [{ campo: "Limite de participações por pessoa no mês" }] });
    const v = regra("vocal3_complementar");
    const f = prepararSalvamento(v, entradaDe(v, { parametros: { ...v.parametros, funcao: "Contrabaixo" } }), contexto());
    expect(f.ok).toBe(false);
    if (!f.ok) expect(f.erros[0].mensagem).toMatch(/a função “Contrabaixo” não existe neste ministério/);
  });

  it("recusa classificação não permitida, essencial desativada e observação com nome de participante", () => {
    const comp = regra("composicao_vocal");
    expect(prepararSalvamento(comp, entradaDe(comp, { classificacao: "preferencia" }), contexto()).ok).toBe(false);
    const eleg = regra("elegibilidade");
    const semEssencial = prepararSalvamento(eleg, entradaDe(eleg, { ativa: false }), contexto());
    expect(semEssencial.ok).toBe(false);
    if (!semEssencial.ok) {
      expect(semEssencial.erros).toHaveLength(1); // sem repetir a mesma mensagem
      expect(semEssencial.erros[0].mensagem).toMatch(/essencial e não pode ser desativada/);
    }
    const lim = regra("limite_mensal");
    const nome = prepararSalvamento(lim, entradaDe(lim, { observacao: "Pedido da Zélia" }), contexto());
    expect(nome.ok).toBe(false);
    if (!nome.ok) expect(nome.erros[0].mensagem).toMatch(/cita o nome de um participante/);
  });

  it("desativar ou afrouxar uma obrigatória pede confirmação; confirmada, grava; endurecer não pede", () => {
    const v = regra("vocal3_complementar");
    const desativar = prepararSalvamento(v, entradaDe(v, { ativa: false }), contexto());
    expect(desativar.ok && desativar.confirmacaoNecessaria).toMatch(/Vocal 3 como função poderá ser escalada mais de uma vez por mês/);
    const confirmada = prepararSalvamento(v, entradaDe(v, { ativa: false }), contexto(), true);
    expect(confirmada.ok && confirmada.confirmacaoNecessaria).toBeNull();
    const afrouxar = prepararSalvamento(v, entradaDe(v, { parametros: { ...v.parametros, maximo_por_mes: 3 } }), contexto());
    expect(afrouxar.ok && afrouxar.confirmacaoNecessaria).toMatch(/mais vezes por mês/);
    const endurecer = prepararSalvamento(v, entradaDe(v, { parametros: { ...v.parametros, maximo_por_mes: 0 } }), contexto());
    expect(endurecer.ok && endurecer.confirmacaoNecessaria).toBeNull();
    // Preferência desativada nunca pede confirmação
    const afin = regra("afinidade_familiar");
    expect(prepararSalvamento(afin, entradaDe(afin, { ativa: false }), contexto())).toMatchObject({ ok: true, confirmacaoNecessaria: null });
  });

  it("trocar a classificação normaliza os campos ocultos e a observação em branco vira nula", () => {
    const v = regra("vocal3_complementar");
    const p = prepararSalvamento(v, entradaDe(v, { classificacao: "preferencia", observacao: "   " }), contexto());
    expect(p.ok).toBe(true);
    if (p.ok) {
      expect(p.regra.parametros.nao_ocupa_vagas).toEqual([]);
      expect(p.regra.observacao).toBeNull();
    }
  });
});

describe("tiposParaNovaRegra e prepararCriacao", () => {
  it("só o limite por função está disponível com o conjunto padrão; os demais dizem 'edite a existente'", () => {
    const tipos = tiposParaNovaRegra(regrasPadraoDoConjunto());
    expect(tipos).toHaveLength(11); // sem "Instrumento antes do Áudio", que não muda a geração (036)
    expect(tipos.some((t) => t.chave === "prioridade_preenchimento/instrumento_antes_audio")).toBe(false);
    expect(tipos.filter((t) => t.disponivel).map((t) => t.chave)).toEqual(["limite_participacoes/funcao"]);
    expect(tipos.find((t) => t.chave === "afinidade_familiar")!.motivo).toBe("Já existe uma regra deste tipo: edite a existente.");
  });

  it("uma chave que ficou sem regra ativa volta a estar disponível", () => {
    const sem = regrasPadraoDoConjunto().map((r) => (r.codigo === "afinidade_familiar" ? { ...r, ativa: false } : r));
    expect(tiposParaNovaRegra(sem).find((t) => t.chave === "afinidade_familiar")!.disponivel).toBe(true);
  });

  it("cria um limite por função válido e recusa os inválidos", () => {
    const ok = prepararCriacao({
      chave: "limite_participacoes/funcao", classificacao: "obrigatoria", observacao: null,
      parametros: { funcao: "Áudio", maximo_por_mes: 2, vaga_opcional: false },
    }, contexto());
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.prefixoDeCodigo).toBe("limite_funcao");
      expect(ok.regra.parametros).toMatchObject({ escopo: "funcao", funcao: "Áudio", maximo_por_mes: 2, vaga_opcional: false, nao_ocupa_vagas: [], pode_ultrapassar_para: [] });
    }
    // campo obrigatório ausente (função)
    const semFuncao = prepararCriacao({ chave: "limite_participacoes/funcao", classificacao: "obrigatoria", observacao: null, parametros: { funcao: "", maximo_por_mes: 2 } }, contexto());
    expect(semFuncao.ok).toBe(false);
    // função inexistente
    const inexistente = prepararCriacao({ chave: "limite_participacoes/funcao", classificacao: "obrigatoria", observacao: null, parametros: { funcao: "Contrabaixo", maximo_por_mes: 2 } }, contexto());
    expect(inexistente.ok).toBe(false);
    if (!inexistente.ok) expect(inexistente.erros[0].mensagem).toMatch(/Regra nova \(Limite de participações por função\), campo “Função”: a função “Contrabaixo” não existe/);
    // função que já tem limite ativo (Vocal 3)
    const repetida = prepararCriacao({ chave: "limite_participacoes/funcao", classificacao: "obrigatoria", observacao: null, parametros: { funcao: "Vocal 3", maximo_por_mes: 2 } }, contexto());
    expect(repetida.ok).toBe(false);
    if (!repetida.ok) expect(repetida.erros[0].mensagem).toMatch(/já existe um limite de participações para a função “Vocal 3”/);
  });

  it("recusa tipo desconhecido (explica que exige desenvolvimento) e tipo que já tem regra", () => {
    const desconhecido = prepararCriacao({ chave: "agenda", classificacao: "obrigatoria", observacao: null, parametros: {} }, contexto());
    expect(desconhecido.ok).toBe(false);
    if (!desconhecido.ok) expect(desconhecido.erros[0].mensagem).toMatch(/exige desenvolvimento do aplicativo/);
    const jaTem = prepararCriacao({ chave: "afinidade_familiar", classificacao: "preferencia", observacao: null, parametros: {} }, contexto());
    expect(jaTem.ok).toBe(false);
    if (!jaTem.ok) expect(jaTem.erros[0].mensagem).toMatch(/Edite a existente/);
  });
});
