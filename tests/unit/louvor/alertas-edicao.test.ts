// T101: `alertasDeEdicao`: na edição manual de uma vaga, avisa quando NASCE uma violação dos limites
// obrigatórios do RF-041 (Vocal 3 no mês; duas vagas no mesmo culto sem exceção de acúmulo). Compara a
// conferência antes e depois da edição hipotética. Dependência não gera aviso na edição.
import { describe, expect, it } from "vitest";
import { alertasDeEdicao } from "@/lib/louvor/alertas-edicao";
import { criarCenario, type EscalaExistenteFabrica, type OpcoesCenario } from "./fabrica";

const D1 = "2026-11-08";
const D2 = "2026-11-15";
const escala = (data: string, vagas: EscalaExistenteFabrica["vagas"]): EscalaExistenteFabrica => ({ data, situacao: "rascunho", vagas });
const solo = (data: string, funcao: string, pessoa: string | null, rotulo = funcao) => escala(data, [{ funcao, rotulo, pessoa }]);

const pessoas: OpcoesCenario["pessoas"] = [
  { nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Vocal 3", "Áudio", "Vocal"] },
  { nome: "Pessoa 02", sexo: "masculino", aptidoes: ["Bateria", "Guitarra", "Violão"] },
];

function avisar(o: Partial<OpcoesCenario>, edicao: (c: ReturnType<typeof criarCenario>) => Parameters<typeof alertasDeEdicao>[1]) {
  const c = criarCenario({ pessoas, datas: [D1, D2], ...o });
  return { c, alertas: alertasDeEdicao(c.dados, edicao(c)) };
}

describe("avisosDeEdicao", () => {
  it("criar a segunda participação de uma pessoa de Vocal 3 no mês avisa", () => {
    const { alertas, c } = avisar({ escalasExistentes: [solo(D1, "Vocal 3", "Pessoa 01"), solo(D2, "Áudio", null, "Áudio 1")] },
      (c) => ({ escalaId: "escala-existente-2", vagaId: "vaga-2-1", funcaoId: c.idFuncao("Áudio"), rotulo: "Áudio 1", pessoaId: c.idPessoa("Pessoa 01") }));
    expect(alertas).toEqual([{
      tipo: "limite_regra", regra: "vocal3_complementar", pessoaId: c.idPessoa("Pessoa 01"), pessoa: "Pessoa 01",
      funcao: "Vocal 3", maximo: 1, // o texto do alerta precisa da função e do máximo (006)
    }]);
  });

  it("dar a mesma pessoa a duas vagas do culto, sem exceção de acúmulo, avisa; com a exceção, não", () => {
    const escalas = [escala(D1, [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 02" }, { funcao: "Guitarra", rotulo: "Guitarra", pessoa: null }])];
    const editar = (c: ReturnType<typeof criarCenario>) => ({ escalaId: "escala-existente-1", vagaId: "vaga-1-2", funcaoId: c.idFuncao("Guitarra"), rotulo: "Guitarra", pessoaId: c.idPessoa("Pessoa 02") });
    const sem = avisar({ escalasExistentes: escalas }, editar);
    expect(sem.alertas.map((a) => a.regra)).toEqual(["uma_funcao_por_culto"]);
    const com = avisar({ escalasExistentes: escalas, excecoesAcumulo: [["Pessoa 02", "Bateria", "Guitarra"]] }, editar);
    expect(com.alertas).toEqual([]);
  });

  it("vaga nova (sem identificador) também é avaliada", () => {
    const { alertas } = avisar({ escalasExistentes: [solo(D1, "Vocal 3", "Pessoa 01"), solo(D2, "Bateria", "Pessoa 02")] },
      (c) => ({ escalaId: "escala-existente-2", vagaId: null, funcaoId: c.idFuncao("Áudio"), rotulo: "Áudio 1", pessoaId: c.idPessoa("Pessoa 01") }));
    expect(alertas.map((a) => a.regra)).toEqual(["vocal3_complementar"]);
  });

  it("não avisa quando a violação já existia antes da edição", () => {
    const { alertas } = avisar({ escalasExistentes: [solo(D1, "Vocal 3", "Pessoa 01"), solo(D2, "Áudio", "Pessoa 01", "Áudio 1")] },
      (c) => ({ escalaId: "escala-existente-2", vagaId: "vaga-2-1", funcaoId: c.idFuncao("Áudio"), rotulo: "Áudio 1 (principal)", pessoaId: c.idPessoa("Pessoa 01") }));
    expect(alertas).toEqual([]);
  });

  it("não avisa quando a edição CORRIGE a violação ou deixa a vaga em aberto", () => {
    const base = { escalasExistentes: [solo(D1, "Vocal 3", "Pessoa 01"), solo(D2, "Áudio", "Pessoa 01", "Áudio 1")] };
    const tirar = avisar(base, (c) => ({ escalaId: "escala-existente-2", vagaId: "vaga-2-1", funcaoId: c.idFuncao("Áudio"), rotulo: "Áudio 1", pessoaId: null }));
    expect(tirar.alertas).toEqual([]);
    const trocar = avisar({ ...base, pessoas: [...pessoas, { nome: "Pessoa 03", aptidoes: ["Áudio"] }] },
      (c) => ({ escalaId: "escala-existente-2", vagaId: "vaga-2-1", funcaoId: c.idFuncao("Áudio"), rotulo: "Áudio 1", pessoaId: c.idPessoa("Pessoa 03") }));
    expect(trocar.alertas).toEqual([]);
  });

  it("dependência quebrada na edição NÃO gera aviso: só aparece na conferência", () => {
    const { alertas } = avisar({ escalasExistentes: [solo(D1, "Áudio", "Pessoa 01", "Áudio 1"), solo(D2, "Bateria", null)], dependencias: [["Pessoa 02", "Pessoa 01"]] },
      (c) => ({ escalaId: "escala-existente-2", vagaId: "vaga-2-1", funcaoId: c.idFuncao("Bateria"), rotulo: "Bateria", pessoaId: c.idPessoa("Pessoa 02") }));
    expect(alertas).toEqual([]);
  });

  it("edição de escala que não existe no retrato não avisa (nada a comparar)", () => {
    const { alertas } = avisar({ escalasExistentes: [solo(D1, "Bateria", "Pessoa 02")] },
      (c) => ({ escalaId: "outra", vagaId: null, funcaoId: c.idFuncao("Bateria"), rotulo: "Bateria", pessoaId: c.idPessoa("Pessoa 02") }));
    expect(alertas).toEqual([]);
  });
});
