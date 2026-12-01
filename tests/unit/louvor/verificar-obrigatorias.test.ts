// T035: `verificar` aponta, a partir das escalas DADAS (as atuais, não o resultado da geração), cada
// violação de regra obrigatória. É escrito separado do gerador para que o teste de propriedade tenha
// valor: o gerador nunca pode produzir algo que este verificador reprove.
import { describe, expect, it } from "vitest";
import { verificar } from "@/lib/louvor/verificar";
import { criarCenario, type EscalaExistenteFabrica, type OpcoesCenario } from "./fabrica";

const D1 = "2026-11-08";
const D2 = "2026-11-15";

// Pessoas fictícias padrão: duas mulheres e um homem com vocal, mais Áudio e Vocal 3.
const base: OpcoesCenario["pessoas"] = [
  { nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Vocal", "Ministro de Louvor"] },
  { nome: "Pessoa 02", sexo: "feminino", aptidoes: ["Vocal"] },
  { nome: "Pessoa 03", sexo: "masculino", aptidoes: ["Vocal", "Guitarra", "Ministro de Louvor"] },
  { nome: "Pessoa 04", sexo: "feminino", aptidoes: ["Vocal 3", "Áudio"] },
  { nome: "Pessoa 05", sexo: "masculino", aptidoes: ["Bateria", "Violão"] },
];

const escala = (data: string, vagas: EscalaExistenteFabrica["vagas"], situacao: EscalaExistenteFabrica["situacao"] = "rascunho"): EscalaExistenteFabrica =>
  ({ data, situacao, vagas });

const trioValido = (data: string) =>
  escala(data, [
    { funcao: "Ministro de Louvor", rotulo: "Ministro de Louvor", pessoa: "Pessoa 01" },
    { funcao: "Vocal", rotulo: "Vocal 1", pessoa: "Pessoa 02" },
    { funcao: "Vocal", rotulo: "Vocal 2", pessoa: "Pessoa 03" },
  ]);

function violacoes(opcoes: Partial<OpcoesCenario> & Pick<OpcoesCenario, "escalasExistentes">, pessoas = base) {
  const c = criarCenario({ pessoas, ...opcoes });
  return { v: verificar(c.dados).violacoes, c };
}

describe("verificar: regras obrigatórias", () => {
  it("escala sem violação devolve lista vazia (e escala vazia também)", () => {
    expect(violacoes({ escalasExistentes: [trioValido(D1)] }).v).toEqual([]);
    expect(violacoes({ escalasExistentes: [] }).v).toEqual([]);
  });

  describe("elegibilidade", () => {
    it("pessoa indisponível ou sem resposta numa data coberta pela consulta", () => {
      const pessoas = base.map((p) => (p.nome === "Pessoa 02" ? { ...p, indisponivel: [D1] } : p.nome === "Pessoa 03" ? { ...p, semResposta: true } : p));
      const { v, c } = violacoes({ escalasExistentes: [trioValido(D1)] }, pessoas);
      const eleg = v.filter((x) => x.codigo === "elegibilidade");
      expect(eleg).toHaveLength(2);
      expect(eleg.find((x) => x.pessoaId === c.idPessoa("Pessoa 02"))?.dados.motivo).toBe("indisponivel");
      expect(eleg.find((x) => x.pessoaId === c.idPessoa("Pessoa 03"))?.dados.motivo).toBe("sem_resposta");
    });

    it("em data que não está em nenhuma consulta a disponibilidade não é avaliada", () => {
      const pessoas = base.map((p) => ({ ...p, indisponivel: [D1], semResposta: false }));
      expect(violacoes({ semConsulta: true, escalasExistentes: [trioValido(D1)] }, pessoas).v).toEqual([]);
      expect(violacoes({ datas: [D2], escalasExistentes: [trioValido(D1)] }, pessoas).v).toEqual([]);
    });

    it("pessoa sem aptidão para a função da vaga", () => {
      const { v, c } = violacoes({
        escalasExistentes: [escala(D1, [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 02" }])],
      });
      expect(v).toHaveLength(1);
      expect(v[0]).toMatchObject({ codigo: "elegibilidade", data: D1, pessoaId: c.idPessoa("Pessoa 02") });
      expect(v[0].dados.motivo).toBe("sem_aptidao");
    });
  });

  describe("composição vocal", () => {
    it("três mulheres ou dois homens no trio violam; dois vocais femininos e um masculino não", () => {
      const tres = escala(D1, [
        { funcao: "Ministro de Louvor", rotulo: "Ministro de Louvor", pessoa: "Pessoa 01" },
        { funcao: "Vocal", rotulo: "Vocal 1", pessoa: "Pessoa 02" },
        { funcao: "Vocal", rotulo: "Vocal 2", pessoa: "Pessoa 04" },
      ]);
      const pessoas = base.map((p) => (p.nome === "Pessoa 04" ? { ...p, aptidoes: ["Vocal"] } : p));
      expect(violacoes({ escalasExistentes: [tres] }, pessoas).v.map((x) => x.codigo)).toEqual(["composicao_vocal"]);
      expect(violacoes({ escalasExistentes: [trioValido(D1)] }).v).toEqual([]);
    });

    it("trio incompleto que ainda respeita os limites não é violação (a vaga em aberto é só informativa)", () => {
      const incompleto = escala(D1, [
        { funcao: "Ministro de Louvor", rotulo: "Ministro de Louvor", pessoa: "Pessoa 01" },
        { funcao: "Vocal", rotulo: "Vocal 1", pessoa: "Pessoa 02" },
        { funcao: "Vocal", rotulo: "Vocal 2", pessoa: null },
      ]);
      const c = criarCenario({ pessoas: base, escalasExistentes: [incompleto] });
      const r = verificar(c.dados);
      expect(r.violacoes).toEqual([]);
      expect(r.vagasEmAberto).toEqual([{ data: D1, rotulo: "Vocal 2" }]);
    });

    it("pessoa sem sexo informado no trio", () => {
      const pessoas = base.map((p) => (p.nome === "Pessoa 02" ? { ...p, sexo: null } : p));
      const { v } = violacoes({ escalasExistentes: [trioValido(D1)] }, pessoas);
      expect(v.map((x) => x.codigo)).toEqual(["composicao_vocal"]);
      expect(v[0].dados.motivo).toBe("sexo_nao_informado");
    });
  });

  describe("Vocal 3", () => {
    it("pessoa de Vocal 3 em Ministro, Vocal 1 ou Vocal 2 viola; em Áudio não", () => {
      const pessoas = base.map((p) => (p.nome === "Pessoa 04" ? { ...p, aptidoes: ["Vocal 3", "Áudio", "Vocal"] } : p));
      const emVocal1 = escala(D1, [
        { funcao: "Vocal", rotulo: "Vocal 1", pessoa: "Pessoa 04" },
      ]);
      const r1 = violacoes({ escalasExistentes: [emVocal1] }, pessoas).v.filter((x) => x.codigo === "vocal3_complementar");
      expect(r1).toHaveLength(1);
      expect(r1[0].dados.motivo).toBe("vaga_vocal_principal");
      const emAudio = escala(D1, [{ funcao: "Áudio", rotulo: "Áudio 1", pessoa: "Pessoa 04" }]);
      expect(violacoes({ escalasExistentes: [emAudio] }).v).toEqual([]);
    });

    it("a segunda participação de uma pessoa de Vocal 3 no mês viola, na data da segunda", () => {
      const e1 = escala(D1, [{ funcao: "Vocal 3", rotulo: "Vocal 3", pessoa: "Pessoa 04" }]);
      const e2 = escala(D2, [{ funcao: "Áudio", rotulo: "Áudio 1", pessoa: "Pessoa 04" }]);
      const { v, c } = violacoes({ escalasExistentes: [e1, e2] });
      expect(v).toHaveLength(1);
      expect(v[0]).toMatchObject({ codigo: "vocal3_complementar", data: D2, pessoaId: c.idPessoa("Pessoa 04") });
      expect(v[0].dados.motivo).toBe("segunda_participacao");
    });
  });

  describe("uma função por culto", () => {
    const duas = escala(D1, [
      { funcao: "Ministro de Louvor", rotulo: "Ministro de Louvor", pessoa: "Pessoa 03" },
      { funcao: "Guitarra", rotulo: "Guitarra", pessoa: "Pessoa 03" },
    ]);

    it("duas vagas da mesma pessoa no culto, sem exceção, violam", () => {
      const { v } = violacoes({ escalasExistentes: [duas] });
      expect(v.map((x) => x.codigo)).toContain("uma_funcao_por_culto");
    });

    it("com a exceção de acúmulo cadastrada para o par, não viola (e é uma participação só)", () => {
      const { v } = violacoes({ escalasExistentes: [duas], excecoesAcumulo: [["Pessoa 03", "Ministro de Louvor", "Guitarra"]] });
      expect(v).toEqual([]);
    });

    it("exceção de outro par não vale; três vagas violam mesmo com exceção", () => {
      const outroPar = violacoes({ escalasExistentes: [duas], excecoesAcumulo: [["Pessoa 03", "Ministro de Louvor", "Vocal"]] }).v;
      expect(outroPar.map((x) => x.codigo)).toContain("uma_funcao_por_culto");
      const tres = escala(D1, [
        { funcao: "Ministro de Louvor", rotulo: "Ministro de Louvor", pessoa: "Pessoa 03" },
        { funcao: "Guitarra", rotulo: "Guitarra", pessoa: "Pessoa 03" },
        { funcao: "Vocal", rotulo: "Vocal 1", pessoa: "Pessoa 03" },
      ]);
      const v3 = violacoes({ escalasExistentes: [tres], excecoesAcumulo: [["Pessoa 03", "Ministro de Louvor", "Guitarra"]] }).v;
      expect(v3.map((x) => x.codigo)).toContain("uma_funcao_por_culto");
    });

    it("a mesma função duas vezes (Vocal 1 e Vocal 2) é violação, pois um par precisa de funções diferentes", () => {
      const vocais = escala(D1, [
        { funcao: "Vocal", rotulo: "Vocal 1", pessoa: "Pessoa 02" },
        { funcao: "Vocal", rotulo: "Vocal 2", pessoa: "Pessoa 02" },
      ]);
      expect(violacoes({ escalasExistentes: [vocais] }).v.map((x) => x.codigo)).toContain("uma_funcao_por_culto");
    });
  });

  describe("dependência entre pessoas", () => {
    it("a dependente escalada sem a requerida viola; com ela, não", () => {
      const sem = escala(D1, [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 05" }]);
      const { v, c } = violacoes({ escalasExistentes: [sem], dependencias: [["Pessoa 05", "Pessoa 04"]] });
      expect(v).toHaveLength(1);
      expect(v[0]).toMatchObject({ codigo: "dependencia_pessoas", data: D1, pessoaId: c.idPessoa("Pessoa 05") });
      const com = escala(D1, [
        { funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 05" },
        { funcao: "Áudio", rotulo: "Áudio 1", pessoa: "Pessoa 04" },
      ]);
      expect(violacoes({ escalasExistentes: [com], dependencias: [["Pessoa 05", "Pessoa 04"]] }).v).toEqual([]);
    });
  });
});
