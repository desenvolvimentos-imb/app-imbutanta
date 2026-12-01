// T059: o gerador busca as regras de PREFERÊNCIA na ordem de prioridade da spec (cenários 1 a 11 da
// História 3): equilíbrio, limite de duas participações, Áudio, instrumento antes de Áudio, afinidade
// familiar e a preferência do dependente no Áudio. Cenários minúsculos e fictícios.
import { describe, expect, it } from "vitest";
import { gerar } from "@/lib/louvor/gerar";
import type { Flexibilizacao, ResultadoGeracao } from "@/lib/louvor/tipos";
import { regrasPadraoParaMotor } from "@/lib/louvor/regras-padrao";
import { criarCenario, type Cenario, type OpcoesCenario } from "./fabrica";

const D0 = "2026-11-01"; // fora das datas pedidas: participações que já existem
const D00 = "2026-11-02";
const D1 = "2026-11-08";
const D2 = "2026-11-15";
const D3 = "2026-11-22";

const quem = (c: Cenario, r: ResultadoGeracao, data: string, rotulo: string): string | null => {
  const v = r.escalas.find((e) => e.data === data)?.vagas.find((x) => x.rotulo === rotulo);
  return v?.pessoaId ? c.nomeDaPessoa(v.pessoaId) : null;
};
const escalados = (c: Cenario, r: ResultadoGeracao, data: string) =>
  (r.escalas.find((e) => e.data === data)?.vagas ?? []).filter((v) => v.pessoaId).map((v) => c.nomeDaPessoa(v.pessoaId!));
const flex = (r: ResultadoGeracao, codigo: Flexibilizacao["codigo"]) => r.flexibilizacoes.filter((f) => f.codigo === codigo);

function gerarCom(opcoes: OpcoesCenario) {
  const c = criarCenario(opcoes);
  return { c, r: gerar(c.dados, c.pedido) };
}
const participacao = (data: string, funcao: string, pessoa: string) => ({ data, vagas: [{ funcao, rotulo: funcao, pessoa }] });

describe("equilíbrio e limite de participações", () => {
  it("entre pessoas aptas e disponíveis, tem prioridade quem tem menos participações (contando as existentes)", () => {
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }, { nome: "Pessoa 02", aptidoes: ["Bateria"] }],
      datas: [D1], escalasExistentes: [participacao(D0, "Bateria", "Pessoa 01")],
    });
    expect(quem(c, r, D1, "Bateria")).toBe("Pessoa 02");
  });

  it("distribui as participações entre as datas, em vez de repetir sempre a mesma pessoa", () => {
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }, { nome: "Pessoa 02", aptidoes: ["Bateria"] }],
      datas: [D1, D2],
    });
    expect(new Set([quem(c, r, D1, "Bateria"), quem(c, r, D2, "Bateria")]).size).toBe(2);
  });

  it("o limite de duas é ultrapassado para preencher vaga PRINCIPAL, com a participação justificada", () => {
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }],
      datas: [D1], escalasExistentes: [participacao(D0, "Bateria", "Pessoa 01"), participacao(D00, "Bateria", "Pessoa 01")],
    });
    expect(quem(c, r, D1, "Bateria")).toBe("Pessoa 01");
    const acima = flex(r, "acima_do_limite");
    expect(acima).toHaveLength(1);
    expect(acima[0]).toMatchObject({ data: D1, pessoaId: c.idPessoa("Pessoa 01") });
    expect(acima[0].dados).toMatchObject({ participacao: 3, limite: 2, motivo: "vaga_principal" });
  });

  it("o limite é ultrapassado para garantir ao menos uma pessoa no Áudio", () => {
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Áudio"] }],
      datas: [D1], escalasExistentes: [participacao(D0, "Áudio", "Pessoa 01"), participacao(D00, "Áudio", "Pessoa 01")],
    });
    expect(quem(c, r, D1, "Áudio 1")).toBe("Pessoa 01");
    expect(flex(r, "acima_do_limite")[0]?.dados.motivo).toBe("audio_minimo");
  });

  it("ninguém passa de duas participações só para preencher a SEGUNDA vaga de Áudio", () => {
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Áudio"] }, { nome: "Pessoa 02", aptidoes: ["Áudio"] }],
      datas: [D1],
      escalasExistentes: [participacao(D0, "Áudio", "Pessoa 02"), participacao(D00, "Áudio", "Pessoa 02")],
    });
    expect(quem(c, r, D1, "Áudio 1")).toBe("Pessoa 01");
    expect(quem(c, r, D1, "Áudio 2")).toBeNull();
    const l = r.limitacoes.find((x) => x.vaga === "Áudio 2");
    expect(l?.motivo).toMatch(/limite de participações/);
    expect(flex(r, "audio_incompleto")).toHaveLength(1);
  });

  it("a segunda vaga de Áudio também é preenchida por quem já tem uma participação (dentro do limite)", () => {
    // Achado da validação local de um mês completo: o equilíbrio somava o peso de quem entra, então
    // deixar a vaga vazia sempre "equilibrava mais" e a segunda vaga ficava em aberto em todas as datas.
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Áudio"] }, { nome: "Pessoa 02", aptidoes: ["Áudio"] }],
      datas: [D1], escalasExistentes: [participacao(D0, "Áudio", "Pessoa 01")],
    });
    expect([quem(c, r, D1, "Áudio 1"), quem(c, r, D1, "Áudio 2")].sort()).toEqual(["Pessoa 01", "Pessoa 02"]);
    expect(flex(r, "audio_incompleto")).toHaveLength(0);
    expect(flex(r, "acima_do_limite")).toHaveLength(0);
  });

  it("na segunda vaga de Áudio, tem prioridade quem tem menos participações", () => {
    const { c, r } = gerarCom({
      pessoas: [
        { nome: "Pessoa 01", aptidoes: ["Áudio"] }, { nome: "Pessoa 02", aptidoes: ["Áudio"] }, { nome: "Pessoa 03", aptidoes: ["Áudio"] },
      ],
      datas: [D1],
      escalasExistentes: [participacao(D0, "Áudio", "Pessoa 01"), participacao(D0, "Áudio", "Pessoa 02"), participacao(D00, "Áudio", "Pessoa 02")],
    });
    // Pessoa 03 (0) e Pessoa 01 (1) entram; Pessoa 02 (2) ficaria em 3
    expect([quem(c, r, D1, "Áudio 1"), quem(c, r, D1, "Áudio 2")].sort()).toEqual(["Pessoa 01", "Pessoa 03"]);
  });

  it("duas pessoas no Áudio quando ambas estão dentro do limite", () => {
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Áudio"] }, { nome: "Pessoa 02", aptidoes: ["Áudio"] }], datas: [D1],
    });
    expect([quem(c, r, D1, "Áudio 1"), quem(c, r, D1, "Áudio 2")].sort()).toEqual(["Pessoa 01", "Pessoa 02"]);
    expect(flex(r, "audio_incompleto")).toHaveLength(0);
  });

  it("nenhuma pessoa possível no Áudio: o problema é apresentado ao líder para decisão", () => {
    const { r } = gerarCom({ pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }], datas: [D1] });
    const decisoes = r.limitacoes.filter((l) => l.gravidade === "decisao_do_lider");
    expect(decisoes.map((l) => l.vaga)).toEqual(["Áudio 1", "Áudio 2"].slice(0, decisoes.length));
    expect(decisoes.length).toBeGreaterThan(0);
  });

  it("instrumento antes de Áudio: a pessoa disputada vai para o instrumento", () => {
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria", "Áudio"] }], datas: [D1],
    });
    expect(quem(c, r, D1, "Bateria")).toBe("Pessoa 01");
    expect(quem(c, r, D1, "Áudio 1")).toBeNull();
  });

  it("pessoa de Vocal 3 não é escalada mais de uma vez para 'igualar' às demais", () => {
    const { c, r } = gerarCom({
      pessoas: [
        { nome: "Pessoa 01", aptidoes: ["Áudio"] },
        { nome: "Pessoa 02", aptidoes: ["Vocal 3", "Áudio"] },
      ],
      datas: [D1, D2, D3],
    });
    const vezes = [D1, D2, D3].filter((d) => escalados(c, r, d).includes("Pessoa 02")).length;
    expect(vezes).toBeLessThanOrEqual(1);
  });
});

describe("afinidade familiar", () => {
  // Dois integrantes de uma família (Teclado e Violão) e outra pessoa que também toca violão.
  // Só a Pessoa 01 toca teclado: a vaga de Teclado é dela (a família entra no culto de qualquer jeito).
  const pessoas: OpcoesCenario["pessoas"] = [
    { nome: "Pessoa 01", aptidoes: ["Teclado"] },
    { nome: "Pessoa 02", aptidoes: ["Violão"] },
    { nome: "Pessoa 04", aptidoes: ["Violão"] },
  ];

  it("escala juntos, no mesmo culto, os integrantes do grupo quando todos podem", () => {
    // Com a mesma contagem de participações para todos, a família (Pessoa 01 e 02) fica junta no culto;
    // a Pessoa 04, que faria o mesmo violão, fica de fora.
    const { c, r } = gerarCom({ pessoas, datas: [D1], grupos: [{ nome: "Família Exemplo", integrantes: ["Pessoa 01", "Pessoa 02"] }] });
    expect(escalados(c, r, D1)).toEqual(expect.arrayContaining(["Pessoa 01", "Pessoa 02"]));
    expect(escalados(c, r, D1)).not.toContain("Pessoa 04");
    expect(flex(r, "familia_separada")).toEqual([]);
  });

  it("separa quando só um está disponível, e registra o motivo", () => {
    const sem = pessoas.map((p) => (p.nome === "Pessoa 02" ? { ...p, indisponivel: [D1] } : p));
    const { c, r } = gerarCom({ pessoas: sem, datas: [D1], grupos: [{ nome: "Família Exemplo", integrantes: ["Pessoa 01", "Pessoa 02"] }] });
    // A pessoa 01 pode ser escalada sozinha (é a regra de preferência que cede)
    const f = flex(r, "familia_separada");
    if (escalados(c, r, D1).includes("Pessoa 01")) {
      expect(f).toHaveLength(1);
      expect(f[0]).toMatchObject({ data: D1, pessoaId: c.idPessoa("Pessoa 02") });
      expect(f[0].dados.motivo).toBe("indisponivel");
    }
    expect(escalados(c, r, D1)).not.toContain("Pessoa 02");
  });

  it("quem não respondeu aparece como 'sem resposta', nunca como indisponível", () => {
    const sem = pessoas.map((p) => (p.nome === "Pessoa 02" ? { ...p, semResposta: true } : p));
    const { r } = gerarCom({ pessoas: sem, datas: [D1], grupos: [{ nome: "Família Exemplo", integrantes: ["Pessoa 01", "Pessoa 02"] }] });
    for (const f of flex(r, "familia_separada")) expect(f.dados.motivo).toBe("sem_resposta");
  });

  it("separa quando não há função adequada para o outro (as vagas dele já estão ocupadas)", () => {
    const duasDeTeclado: OpcoesCenario["pessoas"] = [
      { nome: "Pessoa 01", aptidoes: ["Teclado"] },
      { nome: "Pessoa 02", aptidoes: ["Teclado"] },
    ];
    const { c, r } = gerarCom({ pessoas: duasDeTeclado, datas: [D1], grupos: [{ nome: "Família Exemplo", integrantes: ["Pessoa 01", "Pessoa 02"] }] });
    expect(escalados(c, r, D1)).toHaveLength(1);
    const f = flex(r, "familia_separada");
    expect(f).toHaveLength(1);
    expect(f[0].dados.motivo).toBe("sem_funcao");
  });

  it("o equilíbrio vence a afinidade: não sobrecarrega um integrante só para manter a família junta", () => {
    const { c, r } = gerarCom({
      pessoas, datas: [D1], grupos: [{ nome: "Família Exemplo", integrantes: ["Pessoa 01", "Pessoa 02"] }],
      // A pessoa 02 já tem duas participações; a 04 (mesma função) está livre
      escalasExistentes: [participacao(D0, "Violão", "Pessoa 02"), participacao(D00, "Violão", "Pessoa 02")],
    });
    expect(quem(c, r, D1, "Violão")).toBe("Pessoa 04");
    const f = flex(r, "familia_separada");
    if (escalados(c, r, D1).includes("Pessoa 01")) expect(f[0]?.dados.motivo).toBe("equilibrio");
  });

  it("a ordem de prioridade vem dos dados: com a afinidade antes do equilíbrio, a família fica junta", () => {
    const regras = regrasPadraoParaMotor().map((x) => x.codigo === "ordem_de_conflito"
      ? { ...x, parametros: { variante: "ordem_de_conflito", ordem: ["obrigatorias", "vagas_principais", "audio_minimo", "afinidade_familiar", "limite_e_equilibrio", "audio_segunda_vaga"] } }
      : x);
    const { c, r } = gerarCom({
      pessoas, datas: [D1], regras, grupos: [{ nome: "Família Exemplo", integrantes: ["Pessoa 01", "Pessoa 02"] }],
      escalasExistentes: [participacao(D0, "Violão", "Pessoa 02"), participacao(D00, "Violão", "Pessoa 02")],
    });
    expect(quem(c, r, D1, "Violão")).toBe("Pessoa 02");
    expect(quem(c, r, D1, "Teclado")).toBe("Pessoa 01");
  });
});

describe("dependente no Áudio", () => {
  const pessoas: OpcoesCenario["pessoas"] = [
    { nome: "Pessoa 01", aptidoes: ["Bateria"] },        // a requerida
    { nome: "Pessoa 02", aptidoes: ["Áudio"] },          // o dependente, apto ao Áudio
    { nome: "Pessoa 03", aptidoes: ["Áudio"] },
  ];

  it("com a requerida escalada e o dependente disponível, a preferência é escalá-lo no Áudio", () => {
    const { c, r } = gerarCom({ pessoas, datas: [D1], dependencias: [["Pessoa 02", "Pessoa 01"]] });
    expect([quem(c, r, D1, "Áudio 1"), quem(c, r, D1, "Áudio 2")]).toContain("Pessoa 02");
    expect(flex(r, "requerida_sem_dependente")).toEqual([]);
  });

  it("requerida escalada sem o dependente quando ele está indisponível, com o motivo registrado", () => {
    const sem = pessoas.map((p) => (p.nome === "Pessoa 02" ? { ...p, indisponivel: [D1] } : p));
    const { c, r } = gerarCom({ pessoas: sem, datas: [D1], dependencias: [["Pessoa 02", "Pessoa 01"]] });
    expect(escalados(c, r, D1)).toContain("Pessoa 01");
    const f = flex(r, "requerida_sem_dependente");
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ data: D1, pessoaId: c.idPessoa("Pessoa 01") });
    expect(f[0].dados).toMatchObject({ dependente: "Pessoa 02", motivo: "indisponivel" });
  });

  it("sem resposta do dependente: o motivo é 'sem resposta', nunca 'indisponível'", () => {
    const sem = pessoas.map((p) => (p.nome === "Pessoa 02" ? { ...p, semResposta: true } : p));
    const { r } = gerarCom({ pessoas: sem, datas: [D1], dependencias: [["Pessoa 02", "Pessoa 01"]] });
    expect(flex(r, "requerida_sem_dependente")[0]?.dados.motivo).toBe("sem_resposta");
  });

  it("por equilíbrio, a requerida pode ser escalada sem o dependente, e o motivo é registrado", () => {
    // O dependente (02) já tem 2 participações e a Pessoa 03 está livre no Áudio
    const { c, r } = gerarCom({
      pessoas, datas: [D1], dependencias: [["Pessoa 02", "Pessoa 01"]],
      escalasExistentes: [participacao(D0, "Áudio", "Pessoa 02"), participacao(D00, "Áudio", "Pessoa 02")],
    });
    expect(escalados(c, r, D1)).toContain("Pessoa 01");
    expect(escalados(c, r, D1)).not.toContain("Pessoa 02");
    expect(flex(r, "requerida_sem_dependente")[0]?.dados.motivo).toBe("equilibrio");
  });
});

describe("ministros só com nomes e exceção de acúmulo (achado da validação local de um mês completo)", () => {
  // Pessoa 01 é a única guitarra do 3º domingo e pode acumular Ministro e Guitarra. No 1º domingo a outra
  // guitarra (Pessoa 04) precisa tocar violão (única violonista), então Pessoa 01 toca guitarra ali também.
  // Sem trocar quem ministra em cada data, Pessoa 01 ministraria no 2º domingo e chegaria a 3 participações;
  // ministrando no 1º (acumulando com a guitarra, uma só participação) ela fica em 2.
  const pessoas: OpcoesCenario["pessoas"] = [
    { nome: "Pessoa 01", sexo: "masculino", aptidoes: ["Ministro de Louvor", "Guitarra"] },
    { nome: "Pessoa 02", sexo: "feminino", aptidoes: ["Ministro de Louvor"], disponivel: [D1, D2] },
    { nome: "Pessoa 03", sexo: "feminino", aptidoes: ["Ministro de Louvor"], disponivel: [D3] },
    { nome: "Pessoa 04", sexo: "masculino", aptidoes: ["Guitarra", "Violão"], disponivel: [D1, D2] },
    { nome: "Pessoa 05", sexo: "feminino", aptidoes: ["Violão"], disponivel: [D2] },
  ];

  it("troca quem ministra em cada data para evitar a 3ª participação, usando a exceção de acúmulo", () => {
    const { c, r } = gerarCom({
      pessoas, datas: [D1, D2, D3],
      excecoesAcumulo: [["Pessoa 01", "Ministro de Louvor", "Guitarra"]],
      ministros: [{ pessoa: "Pessoa 01" }, { pessoa: "Pessoa 02" }, { pessoa: "Pessoa 03" }],
    });
    const vezes = (nome: string) => [D1, D2, D3].filter((d) => escalados(c, r, d).includes(nome)).length;
    expect(vezes("Pessoa 01")).toBe(2);
    expect(flex(r, "acima_do_limite")).toHaveLength(0);
    // cada nome ministra uma vez
    const ministros = [D1, D2, D3].map((d) => quem(c, r, d, "Ministro de Louvor")).sort();
    expect(ministros).toEqual(["Pessoa 01", "Pessoa 02", "Pessoa 03"]);
  });
});

describe("troca de ministros só entre datas em que cada nome pode ministrar", () => {
  it("não leva um ministro para uma data em que ele não está disponível, mesmo que isso poupe uma participação", () => {
    // Pessoa 02 só está disponível no 1º domingo e Pessoa 01 no 2º e no 3º: a troca (Pessoa 02 no 2º) é impossível.
    const { c, r } = gerarCom({
      pessoas: [
        { nome: "Pessoa 01", sexo: "masculino", aptidoes: ["Ministro de Louvor"], disponivel: [D2, D3] },
        { nome: "Pessoa 02", sexo: "feminino", aptidoes: ["Ministro de Louvor"], disponivel: [D1] },
        { nome: "Pessoa 03", sexo: "feminino", aptidoes: ["Ministro de Louvor"], disponivel: [D2, D3] },
      ],
      datas: [D1, D2, D3],
      ministros: [{ pessoa: "Pessoa 01" }, { pessoa: "Pessoa 02" }, { pessoa: "Pessoa 03" }],
    });
    expect(quem(c, r, D1, "Ministro de Louvor")).toBe("Pessoa 02");
    expect([quem(c, r, D2, "Ministro de Louvor"), quem(c, r, D3, "Ministro de Louvor")].sort()).toEqual(["Pessoa 01", "Pessoa 03"]);
  });
});
