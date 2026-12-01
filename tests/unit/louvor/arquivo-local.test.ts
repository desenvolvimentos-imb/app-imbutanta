// T070: o arquivo local (nomes) vira o retrato do motor; o exemplo FICTÍCIO converte, gera sem violar
// regra obrigatória, e os erros de formato são claros. Só o exemplo fictício é usado aqui.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ErroArquivoLocal, arquivoParaRetrato, lerArquivoLocal } from "../../../scripts/louvor/arquivo-para-retrato";
import { escalasEmMarkdown, limitacoesEmMarkdown } from "../../../scripts/louvor/saidas";
import { gerar } from "@/lib/louvor/gerar";
import { validarPedido } from "@/lib/louvor/pedido";
import { verificar } from "@/lib/louvor/verificar";

const exemplo = () => JSON.parse(readFileSync(path.resolve(__dirname, "../../../scripts/louvor/exemplo-ficticio.json"), "utf8"));

describe("arquivo local de dados", () => {
  it("o exemplo fictício converte no retrato e no pedido", () => {
    const { dados, pedido } = arquivoParaRetrato(lerArquivoLocal(exemplo()));
    expect(dados.mes).toBe("2026-11-01");
    expect(dados.hoje).toBe("2026-11-01");
    expect(dados.pessoas).toHaveLength(14);
    expect(dados.regras).toHaveLength(12);
    expect(dados.funcoes.some((f) => f.nome === "Cajon")).toBe(true);
    expect(dados.grupos[0].integrantes).toHaveLength(2);
    expect(dados.escalas).toHaveLength(1);
    expect(pedido.datas).toEqual(["2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29"]);
    expect(pedido.consultaId).toBe("consulta-1");
  });

  it("o exemplo gera sem violação obrigatória nem erro de pedido; as saídas em texto saem sem erro", () => {
    const { dados, pedido } = arquivoParaRetrato(lerArquivoLocal(exemplo()));
    expect(validarPedido(dados, pedido).erros).toEqual([]);
    const resultado = gerar(dados, pedido);
    expect(resultado.escalas).toHaveLength(4);
    const geradas = resultado.escalas.map((e, i) => ({ id: `g${i}`, data: e.data, situacao: "rascunho" as const, vagas: e.vagas }));
    expect(verificar({ ...dados, escalas: [...dados.escalas, ...geradas] }).violacoes).toEqual([]);
    expect(escalasEmMarkdown(dados, resultado)).toContain("| Vaga | Pessoa |");
    expect(limitacoesEmMarkdown(dados, resultado)).toContain("Limitações da geração");
  });

  it("erros de formato são claros", () => {
    expect(() => lerArquivoLocal({ ...exemplo(), mes: "novembro" })).toThrow(ErroArquivoLocal);
    expect(() => lerArquivoLocal({ ...exemplo(), campoInventado: 1 })).toThrow(/formato inválido/);
  });

  it("nome desconhecido, função inexistente e data fora do mês são recusados", () => {
    const base = exemplo();
    const comGrupoErrado = { ...base, grupos: [{ nome: "G", integrantes: ["Pessoa 01", "Fulana Inexistente"] }] };
    expect(() => arquivoParaRetrato(lerArquivoLocal(comGrupoErrado))).toThrow(/Pessoa desconhecida em grupos/);
    const comFuncao = { ...base, restricoesMes: [{ tipo: "funcao_proibida", pessoa: "Pessoa 01", funcao: "Trombone" }], funcoes: ["Vocal"] };
    expect(() => arquivoParaRetrato(lerArquivoLocal(comFuncao))).toThrow(/Função inexistente/);
    const comData = { ...base, pedido: { ...base.pedido, datas: ["2026-12-06"] } };
    expect(() => arquivoParaRetrato(lerArquivoLocal(comData))).toThrow(/fora do mês/);
  });

  it("duas pessoas com o mesmo nome são recusadas", () => {
    const base = exemplo();
    base.pessoas.push({ ...base.pessoas[0], nome: "PESSOA 01" });
    expect(() => arquivoParaRetrato(lerArquivoLocal(base))).toThrow(/mesmo nome/);
  });

  it("o pedido precisa de uma consulta que contenha todas as datas", () => {
    const base = exemplo();
    base.consultas[0].datas = base.consultas[0].datas.slice(0, 2);
    expect(() => arquivoParaRetrato(lerArquivoLocal(base))).toThrow(/Nenhuma consulta contém/);
  });

  it("regras do arquivo, quando informadas, valem no lugar das padrão (para experimentar)", () => {
    const base = exemplo();
    base.regras = [{ codigo: "elegibilidade_de_teste", tipo: "elegibilidade", classificacao: "obrigatoria", parametros: { somente_resposta: "disponivel", exigir_participante_ativo: true, exigir_aptidao: true } }];
    expect(arquivoParaRetrato(lerArquivoLocal(base)).dados.regras).toHaveLength(1);
  });
});
