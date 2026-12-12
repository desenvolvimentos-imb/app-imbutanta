// T037: `validarPedido` aponta, antes de gerar, o que impede (erros) e o que só merece aviso.
import { describe, expect, it } from "vitest";
import { validarPedido } from "@/lib/louvor/pedido";
import { criarCenario, DOMINGOS_NOVEMBRO, type OpcoesCenario } from "./fabrica";

const pessoas: OpcoesCenario["pessoas"] = [
  { nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Vocal", "Ministro de Louvor"] },
  { nome: "Pessoa 02", sexo: "masculino", aptidoes: ["Bateria"] },
];

const codigos = (r: { erros: { codigo: string }[]; avisos: { codigo: string }[] }) => ({
  erros: r.erros.map((e) => e.codigo), avisos: r.avisos.map((a) => a.codigo),
});

describe("validarPedido", () => {
  it("pedido correto não tem erro nem aviso", () => {
    const c = criarCenario({ pessoas });
    expect(codigos(validarPedido(c.dados, c.pedido))).toEqual({ erros: [], avisos: [] });
  });

  it("datas de meses diferentes são erro", () => {
    const c = criarCenario({ pessoas, datas: ["2026-11-29", "2026-12-06"], mes: "2026-11-01" });
    expect(codigos(validarPedido(c.dados, c.pedido)).erros).toContain("datas_de_meses_diferentes");
  });

  it("data fora da consulta é erro", () => {
    const c = criarCenario({ pessoas, datasDoPedido: [...DOMINGOS_NOVEMBRO, "2026-11-30"] });
    expect(codigos(validarPedido(c.dados, c.pedido)).erros).toContain("data_fora_da_consulta");
  });

  it("data anterior a hoje é erro", () => {
    const c = criarCenario({ pessoas, hoje: "2026-11-10" });
    const r = validarPedido(c.dados, c.pedido);
    expect(codigos(r).erros).toContain("data_passada");
    expect(r.erros.find((e) => e.codigo === "data_passada")?.mensagem).toMatch(/08\/11/);
  });

  it("pedido sem datas é erro", () => {
    const c = criarCenario({ pessoas, datasDoPedido: [] });
    expect(codigos(validarPedido(c.dados, c.pedido)).erros).toContain("sem_datas");
  });

  it("função do modelo ausente é erro e lista quais faltam", () => {
    const c = criarCenario({ pessoas, funcoes: ["Vocal", "Teclado"] });
    const r = validarPedido(c.dados, c.pedido);
    const erro = r.erros.find((e) => e.codigo === "funcoes_ausentes");
    expect(erro).toBeDefined();
    expect(erro?.mensagem).toContain("Áudio");
    expect(erro?.mensagem).toContain("Bateria");
    expect(erro?.mensagem).not.toContain("Teclado");
  });

  it("consulta aberta é aviso (não impede)", () => {
    const c = criarCenario({ pessoas, consultaAberta: true });
    const r = validarPedido(c.dados, c.pedido);
    expect(r.erros).toEqual([]);
    expect(codigos(r).avisos).toContain("consulta_aberta");
  });

  it("pessoas sem resposta: aviso com a quantidade", () => {
    const c = criarCenario({
      pessoas: [...pessoas, { nome: "Pessoa 03", semResposta: true }, { nome: "Pessoa 04", semResposta: true }],
    });
    const r = validarPedido(c.dados, c.pedido);
    expect(r.erros).toEqual([]);
    const aviso = r.avisos.find((a) => a.codigo === "pessoas_sem_resposta");
    expect(aviso?.mensagem).toMatch(/2 pessoas/);
    expect(aviso?.detalhes).toMatchObject({ quantidade: 2 });
  });

  it("pessoas com aptidão vocal ou de ministro sem sexo informado: aviso", () => {
    const c = criarCenario({
      pessoas: [...pessoas, { nome: "Pessoa 03", sexo: null, aptidoes: ["Vocal"] }, { nome: "Pessoa 04", sexo: null, aptidoes: ["Teclado"] }],
    });
    const r = validarPedido(c.dados, c.pedido);
    const aviso = r.avisos.find((a) => a.codigo === "pessoas_sem_sexo");
    expect(aviso).toBeDefined();
    expect(aviso?.detalhes).toMatchObject({ quantidade: 1 }); // só a de aptidão vocal conta
  });

  it("data com escala publicada: aviso de que será pulada; com rascunho: aviso de substituição", () => {
    const c = criarCenario({
      pessoas,
      escalasExistentes: [
        { data: "2026-11-08", situacao: "publicada", vagas: [{ funcao: "Bateria", pessoa: "Pessoa 02" }] },
        { data: "2026-11-15", situacao: "rascunho", vagas: [{ funcao: "Bateria", pessoa: "Pessoa 02" }] },
      ],
    });
    const r = validarPedido(c.dados, c.pedido);
    expect(r.erros).toEqual([]);
    expect(r.avisos.find((a) => a.codigo === "datas_publicadas")?.detalhes).toMatchObject({ datas: ["2026-11-08"] });
    expect(r.avisos.find((a) => a.codigo === "datas_com_rascunho")?.detalhes).toMatchObject({ datas: ["2026-11-15"] });
  });
});
