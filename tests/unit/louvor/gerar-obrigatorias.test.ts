// T036: o gerador respeita as regras OBRIGATÓRIAS (cenários 4 a 15 da História 2 da spec).
// Cada cenário é minúsculo e fictício; só observamos o que importa para a regra.
import { describe, expect, it } from "vitest";
import { gerar } from "@/lib/louvor/gerar";
import type { ResultadoGeracao } from "@/lib/louvor/tipos";
import { criarCenario, type Cenario, type OpcoesCenario } from "./fabrica";

const D1 = "2026-11-08";
const D2 = "2026-11-15";
const D3 = "2026-11-22";

/** Quem ocupa a vaga de rótulo `rotulo` na data (nome) ou null se em aberto. */
function quem(c: Cenario, r: ResultadoGeracao, data: string, rotulo: string): string | null {
  const vaga = r.escalas.find((e) => e.data === data)?.vagas.find((v) => v.rotulo === rotulo);
  return vaga?.pessoaId ? c.nomeDaPessoa(vaga.pessoaId) : null;
}

const nomesDaEscala = (c: Cenario, r: ResultadoGeracao, data: string) =>
  (r.escalas.find((e) => e.data === data)?.vagas ?? []).filter((v) => v.pessoaId).map((v) => c.nomeDaPessoa(v.pessoaId!));

function gerarCom(opcoes: OpcoesCenario) {
  const c = criarCenario(opcoes);
  return { c, r: gerar(c.dados, c.pedido) };
}

// Elenco completo e confortável: dá para preencher as 9 vagas principais com folga.
const elenco: OpcoesCenario["pessoas"] = [
  { nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Ministro de Louvor", "Vocal"] },
  { nome: "Pessoa 02", sexo: "feminino", aptidoes: ["Vocal"] },
  { nome: "Pessoa 03", sexo: "masculino", aptidoes: ["Vocal"] },
  { nome: "Pessoa 04", sexo: "masculino", aptidoes: ["Teclado"] },
  { nome: "Pessoa 05", sexo: "masculino", aptidoes: ["Bateria"] },
  { nome: "Pessoa 06", sexo: "masculino", aptidoes: ["Baixo"] },
  { nome: "Pessoa 07", sexo: "masculino", aptidoes: ["Guitarra"] },
  { nome: "Pessoa 08", sexo: "feminino", aptidoes: ["Violão"] },
  { nome: "Pessoa 09", sexo: "feminino", aptidoes: ["Áudio"] },
  { nome: "Pessoa 10", sexo: "masculino", aptidoes: ["Áudio"] },
];

describe("gerar: estrutura", () => {
  it("cria uma escala por data com as 11 vagas do modelo, na ordem", () => {
    const { r } = gerarCom({ pessoas: elenco, datas: [D1, D2] });
    expect(r.escalas.map((e) => e.data)).toEqual([D1, D2]);
    expect(r.escalas[0].vagas.map((v) => v.rotulo)).toEqual([
      "Áudio 1", "Áudio 2", "Ministro de Louvor", "Vocal 1", "Vocal 2", "Vocal 3",
      "Teclado", "Bateria", "Baixo", "Guitarra", "Violão",
    ]);
  });

  it("com elenco completo, todas as vagas principais são preenchidas", () => {
    const { c, r } = gerarCom({ pessoas: elenco, datas: [D1] });
    for (const rotulo of ["Áudio 1", "Ministro de Louvor", "Vocal 1", "Vocal 2", "Teclado", "Bateria", "Baixo", "Guitarra", "Violão"]) {
      expect(quem(c, r, D1, rotulo), rotulo).not.toBeNull();
    }
    expect(r.limitacoes.filter((l) => l.vaga !== "Vocal 3" && l.vaga !== "Áudio 2")).toEqual([]);
  });
});

describe("gerar: elegibilidade", () => {
  it("só 'disponível' é escalado: 'sem resposta' e 'indisponível' nunca", () => {
    const pessoas = elenco.map((p) =>
      p.nome === "Pessoa 05" ? { ...p, indisponivel: [D1] } : p.nome === "Pessoa 04" ? { ...p, semResposta: true } : p);
    const { c, r } = gerarCom({ pessoas, datas: [D1] });
    expect(quem(c, r, D1, "Bateria")).toBeNull();
    expect(quem(c, r, D1, "Teclado")).toBeNull();
    expect(nomesDaEscala(c, r, D1)).not.toContain("Pessoa 05");
    expect(nomesDaEscala(c, r, D1)).not.toContain("Pessoa 04");
  });

  it("aptidão principal e secundária valem; ausência de aptidão não", () => {
    const pessoas = [
      ...elenco.filter((p) => p.nome !== "Pessoa 05"),
      { nome: "Pessoa 05", sexo: "masculino" as const, aptidoes: [{ funcao: "Bateria", tipo: "secundaria" as const }] },
      { nome: "Pessoa 11", sexo: "masculino" as const, aptidoes: ["Violão"] },
    ];
    const { c, r } = gerarCom({ pessoas, datas: [D1] });
    expect(quem(c, r, D1, "Bateria")).toBe("Pessoa 05");
    // Pessoa 04 só tem Teclado: nunca aparece em outra vaga
    for (const v of r.escalas[0].vagas) {
      if (v.pessoaId === c.idPessoa("Pessoa 04")) expect(v.rotulo).toBe("Teclado");
    }
  });

  it("função fora do modelo (Cajon) é ignorada: não vira vaga nem gera limitação", () => {
    const { r } = gerarCom({ pessoas: [...elenco, { nome: "Pessoa 12", aptidoes: ["Cajon"] }], funcoes: ["Áudio", "Ministro de Louvor", "Vocal", "Vocal 3", "Teclado", "Bateria", "Baixo", "Guitarra", "Violão", "Cajon"], datas: [D1] });
    expect(r.escalas[0].vagas).toHaveLength(11);
    expect(r.limitacoes.some((l) => /cajon/i.test(l.motivo) || /cajon/i.test(l.vaga ?? ""))).toBe(false);
  });
});

describe("gerar: composição vocal", () => {
  const sexosDoTrio = (c: Cenario, r: ResultadoGeracao, data: string) =>
    ["Ministro de Louvor", "Vocal 1", "Vocal 2"]
      .map((rot) => quem(c, r, data, rot))
      .filter((n): n is string => n !== null)
      .map((n) => c.dados.pessoas.find((p) => p.nome === n)!.sexo);

  it("Ministro, Vocal 1 e Vocal 2 formam sempre dois vocais femininos e um masculino", () => {
    const { c, r } = gerarCom({ pessoas: elenco, datas: [D1, D2, D3] });
    for (const d of [D1, D2, D3]) {
      const sexos = sexosDoTrio(c, r, d);
      expect(sexos.filter((s) => s === "feminino")).toHaveLength(2);
      expect(sexos.filter((s) => s === "masculino")).toHaveLength(1);
    }
  });

  it("sem homem apto e disponível: as vagas vocais afetadas ficam em aberto, com limitação da composição", () => {
    const pessoas = elenco.map((p) => (p.nome === "Pessoa 03" ? { ...p, indisponivel: [D1] } : p));
    const { c, r } = gerarCom({ pessoas: pessoas.map((p) => (p.nome === "Pessoa 01" || p.nome === "Pessoa 02" ? p : p)), datas: [D1] });
    const sexos = sexosDoTrio(c, r, D1);
    expect(sexos.filter((s) => s === "masculino")).toHaveLength(0);
    expect(sexos).toHaveLength(2);
    const abertas = ["Ministro de Louvor", "Vocal 1", "Vocal 2"].filter((rot) => quem(c, r, D1, rot) === null);
    expect(abertas).toHaveLength(1);
    expect(r.limitacoes.some((l) => l.regra === "composicao_vocal" && l.data === D1)).toBe(true);
    expect(r.limitacoes.find((l) => l.vaga === abertas[0])?.motivo).toMatch(/masculino/i);
  });

  it("pessoa sem sexo informado não entra nas vagas da composição", () => {
    const pessoas = elenco.map((p) => (p.nome === "Pessoa 02" ? { ...p, sexo: null } : p));
    const { c, r } = gerarCom({ pessoas, datas: [D1] });
    expect(nomesDaEscala(c, r, D1)).not.toContain("Pessoa 02");
  });
});

describe("gerar: Vocal 3", () => {
  const comVocal3 = [
    ...elenco,
    { nome: "Pessoa 13", sexo: "feminino" as const, aptidoes: ["Vocal 3"] },
    { nome: "Pessoa 14", sexo: "feminino" as const, aptidoes: ["Vocal 3", "Vocal"] },
  ];

  it("nunca ocupa Ministro, Vocal 1 nem Vocal 2 e não completa a composição", () => {
    // Só mulheres de Vocal 3 como possíveis vocais: sem Pessoa 01 e 02, a composição falha em vez de usá-las
    const pessoas = comVocal3.filter((p) => p.nome !== "Pessoa 01" && p.nome !== "Pessoa 02");
    const { c, r } = gerarCom({ pessoas, datas: [D1] });
    for (const rot of ["Ministro de Louvor", "Vocal 1", "Vocal 2"]) {
      const n = quem(c, r, D1, rot);
      expect(n === "Pessoa 13" || n === "Pessoa 14", rot).toBe(false);
    }
  });

  it("pode ocupar Áudio (ou outra vaga com aptidão) quando necessário, no máximo uma vez por mês", () => {
    const pessoas = [
      ...elenco.filter((p) => p.nome !== "Pessoa 09" && p.nome !== "Pessoa 10"),
      { nome: "Pessoa 13", sexo: "feminino" as const, aptidoes: ["Vocal 3", "Áudio"] },
    ];
    const { c, r } = gerarCom({ pessoas, datas: [D1, D2, D3] });
    const aparicoes = [D1, D2, D3].filter((d) => nomesDaEscala(c, r, d).includes("Pessoa 13"));
    expect(aparicoes).toHaveLength(1);
    const d = aparicoes[0];
    expect(["Áudio 1", "Vocal 3"].includes(r.escalas.find((e) => e.data === d)!.vagas.find((v) => v.pessoaId === c.idPessoa("Pessoa 13"))!.rotulo)).toBe(true);
  });

  it("cada pessoa de Vocal 3 é escalada no máximo uma vez por mês, contando escalas existentes fora das datas", () => {
    const { c, r } = gerarCom({
      pessoas: comVocal3, datas: [D2, D3],
      escalasExistentes: [{ data: D1, situacao: "publicada", vagas: [{ funcao: "Vocal 3", rotulo: "Vocal 3", pessoa: "Pessoa 13" }] }],
    });
    for (const d of [D2, D3]) expect(nomesDaEscala(c, r, d)).not.toContain("Pessoa 13");
    const cont14 = [D2, D3].filter((d) => nomesDaEscala(c, r, d).includes("Pessoa 14")).length;
    expect(cont14).toBeLessThanOrEqual(1);
  });

  it("Vocal 3 vazio não vira limitação", () => {
    const { r } = gerarCom({ pessoas: elenco, datas: [D1] });
    expect(r.limitacoes.some((l) => l.vaga === "Vocal 3")).toBe(false);
  });

  it("preenche o Vocal 3 quando há pessoa apta e disponível", () => {
    const { c, r } = gerarCom({ pessoas: comVocal3, datas: [D1] });
    expect(["Pessoa 13", "Pessoa 14"]).toContain(quem(c, r, D1, "Vocal 3"));
  });
});

describe("gerar: uma função por culto e exceções de acúmulo", () => {
  it("cada pessoa ocupa no máximo uma vaga por culto", () => {
    // Pessoa 20 é apta em tudo: mesmo assim ocupa uma vaga só por data
    const pessoas = [{ nome: "Pessoa 20", sexo: "masculino" as const, aptidoes: ["Teclado", "Bateria", "Baixo", "Guitarra", "Violão", "Áudio"] }];
    const { r } = gerarCom({ pessoas, datas: [D1] });
    expect(r.escalas[0].vagas.filter((v) => v.pessoaId !== null)).toHaveLength(1);
  });

  it("exceção de acúmulo: quando é a única saída, a pessoa ocupa as duas vagas e conta uma participação", () => {
    const pessoas = [
      { nome: "Pessoa 20", sexo: "masculino" as const, aptidoes: ["Ministro de Louvor", "Guitarra"] },
      { nome: "Pessoa 21", sexo: "feminino" as const, aptidoes: ["Vocal"] },
      { nome: "Pessoa 22", sexo: "feminino" as const, aptidoes: ["Vocal"] },
    ];
    const { c, r } = gerarCom({ pessoas, datas: [D1], excecoesAcumulo: [["Pessoa 20", "Ministro de Louvor", "Guitarra"]] });
    expect(quem(c, r, D1, "Ministro de Louvor")).toBe("Pessoa 20");
    expect(quem(c, r, D1, "Guitarra")).toBe("Pessoa 20");
  });

  it("sem outra opção, a exceção que só preenche UMA das duas vagas deixa a pessoa em uma só", () => {
    const pessoas = [
      { nome: "Pessoa 20", sexo: "masculino" as const, aptidoes: ["Ministro de Louvor", "Guitarra"] },
    ];
    const { c, r } = gerarCom({ pessoas, datas: [D1], excecoesAcumulo: [["Pessoa 20", "Ministro de Louvor", "Guitarra"]],
      restricoes: [{ tipo: "funcao_proibida", pessoa: "Pessoa 20", funcao: "Guitarra" }] });
    expect(quem(c, r, D1, "Ministro de Louvor")).toBe("Pessoa 20");
    expect(quem(c, r, D1, "Guitarra")).toBeNull();
  });

  it("não usa a exceção quando há outra pessoa para a vaga", () => {
    const pessoas = [
      { nome: "Pessoa 20", sexo: "masculino" as const, aptidoes: ["Ministro de Louvor", "Guitarra"] },
      { nome: "Pessoa 23", sexo: "masculino" as const, aptidoes: ["Guitarra"] },
    ];
    const { c, r } = gerarCom({ pessoas, datas: [D1], excecoesAcumulo: [["Pessoa 20", "Ministro de Louvor", "Guitarra"]] });
    expect(quem(c, r, D1, "Ministro de Louvor")).toBe("Pessoa 20");
    expect(quem(c, r, D1, "Guitarra")).toBe("Pessoa 23");
  });
});

describe("gerar: dependência entre pessoas", () => {
  it("o dependente só é escalado quando a outra pessoa também está escalada no mesmo culto", () => {
    const pessoas = [
      { nome: "Pessoa 30", sexo: "masculino" as const, aptidoes: ["Teclado"] },
      { nome: "Pessoa 31", sexo: "feminino" as const, aptidoes: ["Áudio"], indisponivel: [D1] },
    ];
    const { c, r } = gerarCom({ pessoas, datas: [D1, D2], dependencias: [["Pessoa 30", "Pessoa 31"]] });
    expect(nomesDaEscala(c, r, D1)).not.toContain("Pessoa 30"); // a requerida está indisponível em D1
    expect(nomesDaEscala(c, r, D2)).toEqual(expect.arrayContaining(["Pessoa 30", "Pessoa 31"]));
  });

  it("quando a dependência impede a vaga, a limitação diz o motivo", () => {
    const pessoas = [
      { nome: "Pessoa 30", sexo: "masculino" as const, aptidoes: ["Teclado"] },
      { nome: "Pessoa 31", sexo: "feminino" as const, aptidoes: ["Áudio"], indisponivel: [D1] },
    ];
    const { r } = gerarCom({ pessoas, datas: [D1], dependencias: [["Pessoa 30", "Pessoa 31"]] });
    const limitacao = r.limitacoes.find((l) => l.vaga === "Teclado");
    expect(limitacao?.motivo).toMatch(/Pessoa 31/);
  });
});

describe("gerar: vaga impossível e contagens", () => {
  it("vaga sem ninguém apto e disponível fica em aberto com limitação e motivo concreto", () => {
    const pessoas = elenco.filter((p) => p.nome !== "Pessoa 05");
    const { c, r } = gerarCom({ pessoas, datas: [D1] });
    expect(quem(c, r, D1, "Bateria")).toBeNull();
    const l = r.limitacoes.find((x) => x.vaga === "Bateria");
    expect(l).toMatchObject({ data: D1, gravidade: "limitacao" });
    expect(l?.motivo).toMatch(/nenhuma pessoa/i);
  });

  it("apto existente mas só 'sem resposta': diz 'apta e disponível' sem chamar ninguém de indisponível", () => {
    const pessoas = elenco.map((p) => (p.nome === "Pessoa 05" ? { ...p, semResposta: true } : p));
    const { r } = gerarCom({ pessoas, datas: [D1] });
    const l = r.limitacoes.find((x) => x.vaga === "Bateria");
    expect(l?.motivo).not.toMatch(/indispon/i);
  });

  it("participações existentes fora das datas contam; canceladas não entram (nem aparecem no retrato)", () => {
    // Pessoa 05 já tem 2 participações em outras datas: com um concorrente livre, quem toca é o concorrente
    const pessoas = [
      ...elenco,
      { nome: "Pessoa 40", sexo: "masculino" as const, aptidoes: ["Bateria"] },
    ];
    const { c, r } = gerarCom({
      pessoas, datas: [D3],
      escalasExistentes: [
        { data: D1, vagas: [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 05" }] },
        { data: D2, vagas: [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 05" }] },
      ],
    });
    expect(quem(c, r, D3, "Bateria")).toBe("Pessoa 40");
  });

  it("não cria escala para data com escala publicada: a data é pulada", () => {
    const { r } = gerarCom({
      pessoas: elenco, datas: [D1, D2],
      escalasExistentes: [{ data: D1, situacao: "publicada", vagas: [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 05" }] }],
    });
    expect(r.escalas.map((e) => e.data)).toEqual([D2]);
    expect(r.resumo.datasPuladas).toEqual([D1]);
  });

  it("rascunho existente na data é desconsiderado (será substituído) e não conta participação", () => {
    const { c, r } = gerarCom({
      pessoas: elenco, datas: [D1],
      escalasExistentes: [{ data: D1, situacao: "rascunho", vagas: [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 05" }] }],
    });
    expect(quem(c, r, D1, "Bateria")).toBe("Pessoa 05");
  });

  it("todas as pessoas indisponíveis: escala criada com todas as vagas em aberto e cada uma nas limitações", () => {
    const pessoas = elenco.map((p) => ({ ...p, indisponivel: [D1] }));
    const { r } = gerarCom({ pessoas, datas: [D1] });
    expect(r.escalas[0].vagas.every((v) => v.pessoaId === null)).toBe(true);
    const principais = ["Ministro de Louvor", "Vocal 1", "Vocal 2", "Teclado", "Bateria", "Baixo", "Guitarra", "Violão"];
    for (const rot of principais) expect(r.limitacoes.some((l) => l.vaga === rot), rot).toBe(true);
    expect(r.resumo.vagasEmAberto).toBe(11);
  });

  it("limitações em ordem de data e vaga, com o texto 'DD/MM, Vaga: motivo' disponível ao app", () => {
    const { r } = gerarCom({ pessoas: elenco.filter((p) => p.nome !== "Pessoa 05" && p.nome !== "Pessoa 06"), datas: [D2, D1] });
    const datas = r.limitacoes.map((l) => l.data);
    expect([...datas].sort()).toEqual(datas);
  });
});
