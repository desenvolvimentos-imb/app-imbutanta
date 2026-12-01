// T100: conferência do mês (cenários 2 a 9 da História 6): a situação do mês, as regras obrigatórias
// descumpridas (com data, pessoa e motivo), as preferências flexibilizadas e as vagas em aberto à
// parte. Sempre das escalas ATUAIS. Cenários fictícios.
import { describe, expect, it } from "vitest";
import { montarConferencia } from "@/lib/louvor/conferencia";
import { criarCenario, type EscalaExistenteFabrica, type OpcoesCenario } from "./fabrica";

const D1 = "2026-11-08";
const D2 = "2026-11-15";

const escala = (data: string, vagas: EscalaExistenteFabrica["vagas"]): EscalaExistenteFabrica => ({ data, situacao: "rascunho", vagas });
const solo = (data: string, funcao: string, pessoa: string | null, rotulo = funcao) => escala(data, [{ funcao, rotulo, pessoa }]);

const pessoas: OpcoesCenario["pessoas"] = [
  { nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Vocal 3", "Áudio"] },
  { nome: "Pessoa 02", sexo: "masculino", aptidoes: ["Bateria"] },
];

function conferir(o: Partial<OpcoesCenario>) {
  const c = criarCenario({ pessoas, datas: [D1, D2], ...o });
  return { c, conf: montarConferencia(c.dados) };
}

describe("situação do mês", () => {
  it("sem nenhuma regra obrigatória descumprida: 'sem pendências'", () => {
    const { conf } = conferir({ escalasExistentes: [solo(D1, "Bateria", "Pessoa 02")] });
    expect(conf.situacao).toBe("sem_pendencias");
    expect(conf.violacoes).toEqual([]);
  });

  it("violação não aceita: 'com pendências'", () => {
    const { conf } = conferir({ escalasExistentes: [solo(D1, "Vocal 3", "Pessoa 01"), solo(D2, "Áudio", "Pessoa 01", "Áudio 1")] });
    expect(conf.situacao).toBe("com_pendencias");
  });

  it("só violações aceitas pelo líder: 'com exceções do líder' (e os itens saem marcados)", () => {
    const { conf } = conferir({
      escalasExistentes: [solo(D1, "Vocal 3", "Pessoa 01"), solo(D2, "Áudio", "Pessoa 01", "Áudio 1")],
      excecoesDoLider: [{ escala: "escala-existente-2", pessoa: "Pessoa 01", regra: "vocal3_complementar" }],
    });
    expect(conf.situacao).toBe("com_excecoes_do_lider");
    expect(conf.violacoes).toHaveLength(1);
    expect(conf.violacoes[0].excecaoDoLider).toBe(true);
    expect(conf.violacoes[0].texto).toMatch(/exceção feita pelo líder/);
  });

  it("uma violação aceita e outra não: 'com pendências'", () => {
    const { conf } = conferir({
      escalasExistentes: [
        solo(D1, "Vocal 3", "Pessoa 01"), solo(D2, "Áudio", "Pessoa 01", "Áudio 1"),
        escala(D2, [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 02" }, { funcao: "Bateria", rotulo: "Bateria 2", pessoa: "Pessoa 02" }]),
      ],
      excecoesDoLider: [{ escala: "escala-existente-2", pessoa: "Pessoa 01", regra: "vocal3_complementar" }],
    });
    expect(conf.situacao).toBe("com_pendencias");
    expect(conf.violacoes.filter((v) => v.excecaoDoLider)).toHaveLength(1);
  });

  it("registro de exceção sem violação correspondente é ignorado: corrigir faz o item sumir", () => {
    const { conf } = conferir({
      escalasExistentes: [solo(D1, "Vocal 3", "Pessoa 01")],
      excecoesDoLider: [{ escala: "escala-existente-1", pessoa: "Pessoa 01", regra: "vocal3_complementar" }],
    });
    expect(conf.situacao).toBe("sem_pendencias");
    expect(conf.violacoes).toEqual([]);
  });

  it("só dois tipos de violação podem ser aceitos como exceção; um registro falso não esconde a dependência", () => {
    const { conf } = conferir({
      escalasExistentes: [solo(D1, "Bateria", "Pessoa 02")], dependencias: [["Pessoa 02", "Pessoa 01"]],
      excecoesDoLider: [{ escala: "escala-existente-1", pessoa: "Pessoa 02", regra: "dependencia_pessoas" }],
    });
    expect(conf.situacao).toBe("com_pendencias");
    expect(conf.violacoes[0].excecaoDoLider).toBe(false);
  });

  it("a exceção de uma pessoa não vale para outra", () => {
    const { conf } = conferir({
      pessoas: [...pessoas, { nome: "Pessoa 03", sexo: "feminino", aptidoes: ["Vocal 3", "Áudio"] }],
      escalasExistentes: [solo(D1, "Vocal 3", "Pessoa 03"), solo(D2, "Áudio", "Pessoa 03", "Áudio 1")],
      excecoesDoLider: [{ escala: "escala-existente-2", pessoa: "Pessoa 01", regra: "vocal3_complementar" }],
    });
    expect(conf.situacao).toBe("com_pendencias");
  });
});

describe("itens da conferência", () => {
  it("dependência quebrada por edição: aparece com a data, a pessoa e o motivo", () => {
    const { conf } = conferir({ escalasExistentes: [solo(D1, "Bateria", "Pessoa 02")], dependencias: [["Pessoa 02", "Pessoa 01"]] });
    expect(conf.violacoes).toHaveLength(1);
    expect(conf.violacoes[0].texto).toBe("Pessoa 02 está escalada(o) em 08/11 sem Pessoa 01, de quem depende.");
  });

  it("indisponível, sem resposta, sem aptidão, duas vagas sem acúmulo e composição vocal quebrada", () => {
    const { conf } = conferir({
      pessoas: [
        { nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Vocal"], indisponivel: [D1] },
        { nome: "Pessoa 02", sexo: "feminino", aptidoes: ["Vocal"], semResposta: true },
        { nome: "Pessoa 03", sexo: "feminino", aptidoes: ["Vocal"] },
        { nome: "Pessoa 04", sexo: "masculino", aptidoes: ["Bateria"] },
      ],
      escalasExistentes: [escala(D1, [
        { funcao: "Vocal", rotulo: "Vocal 1", pessoa: "Pessoa 01" },
        { funcao: "Vocal", rotulo: "Vocal 2", pessoa: "Pessoa 02" },
        { funcao: "Ministro de Louvor", rotulo: "Ministro de Louvor", pessoa: "Pessoa 03" },
        { funcao: "Teclado", rotulo: "Teclado", pessoa: "Pessoa 04" },
        { funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 04" },
      ])],
    });
    const textos = conf.violacoes.map((v) => v.texto).join("\n");
    expect(textos).toMatch(/Pessoa 01 marcou indisponível em 08\/11/);
    expect(textos).toMatch(/Pessoa 02 não marcou disponibilidade em 08\/11/);
    expect(textos).toMatch(/Pessoa 03 não tem aptidão para Ministro de Louvor/);
    expect(textos).toMatch(/Pessoa 04 ocupa 2 vagas no culto de 08\/11/);
    expect(textos).toMatch(/Composição vocal fora de dois vocais femininos e um masculino em 08\/11/);
    expect(textos).not.toMatch(/Pessoa 02 marcou indispon/);
  });

  it("preferências flexibilizadas são listadas com texto, sem tornar a situação pendente", () => {
    const { conf } = conferir({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }],
      escalasExistentes: [solo("2026-11-01", "Bateria", "Pessoa 01"), solo(D1, "Bateria", "Pessoa 01"), solo(D2, "Bateria", "Pessoa 01")],
    });
    expect(conf.situacao).toBe("sem_pendencias");
    expect(conf.flexibilizacoes.map((f) => f.texto).join("\n")).toMatch(/3ª participação no mês/);
  });

  it("vagas em aberto ficam numa lista à parte e não mudam a situação", () => {
    const { conf } = conferir({
      escalasExistentes: [escala(D1, [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 02" }, { funcao: "Baixo", rotulo: "Baixo", pessoa: null }])],
    });
    expect(conf.situacao).toBe("sem_pendencias");
    expect(conf.vagasEmAberto).toEqual([{ data: D1, rotulo: "Baixo" }]);
  });
});

describe("composição vocal incompleta (achado da validação local de um mês completo)", () => {
  const vocais: OpcoesCenario["pessoas"] = [
    { nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Ministro de Louvor", "Vocal"] },
    { nome: "Pessoa 02", sexo: "masculino", aptidoes: ["Vocal"] },
    { nome: "Pessoa 03", sexo: "feminino", aptidoes: ["Vocal"] },
  ];
  const trio = (p1: string | null, p2: string | null, p3: string | null) => escala(D1, [
    { funcao: "Ministro de Louvor", rotulo: "Ministro de Louvor", pessoa: p1 },
    { funcao: "Vocal", rotulo: "Vocal 1", pessoa: p2 },
    { funcao: "Vocal", rotulo: "Vocal 2", pessoa: p3 },
  ]);

  it("uma vaga da composição vazia: não é 'sem pendências', e o item explica a composição", () => {
    const { conf } = conferir({ pessoas: vocais, escalasExistentes: [trio("Pessoa 01", "Pessoa 02", null)] });
    expect(conf.situacao).toBe("com_pendencias");
    expect(conf.violacoes).toHaveLength(1);
    expect(conf.violacoes[0].excecaoDoLider).toBe(false);
    expect(conf.violacoes[0].texto).toMatch(/Composição vocal incompleta em 08\/11 \(1 feminino e 1 masculino/);
  });

  it("composição completa (dois femininos e um masculino): 'sem pendências'", () => {
    const { conf } = conferir({ pessoas: vocais, escalasExistentes: [trio("Pessoa 01", "Pessoa 02", "Pessoa 03")] });
    expect(conf.situacao).toBe("sem_pendencias");
  });

  it("escala sem as vagas da composição (só outras funções) não é cobrada", () => {
    const { conf } = conferir({ escalasExistentes: [solo(D1, "Bateria", "Pessoa 02")] });
    expect(conf.situacao).toBe("sem_pendencias");
  });
});
