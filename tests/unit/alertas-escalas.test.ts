// T012: avisos ao líder (não bloqueiam; FR-017, FR-018).
import { describe, expect, it } from "vitest";
import { lerAlertas, textoDoAlerta, TEXTO_OUTRO_MINISTERIO } from "@/lib/escalas/alertas";

describe("textoDoAviso", () => {
  it("conflito com outro ministério usa a frase da especificação e mostra a outra escala", () => {
    const t = textoDoAlerta({ tipo: "outro_ministerio", ministerio: "Recepção", evento: "Culto de domingo", horario: "09:00:00" });
    expect(t).toContain(TEXTO_OUTRO_MINISTERIO);
    expect(t).toContain("Recepção");
    expect(t).toContain("Culto de domingo");
    expect(t).toContain("09:00");
    expect(t).not.toContain("09:00:00");
  });
  it("falta de aptidão cita a função", () => {
    expect(textoDoAlerta({ tipo: "sem_aptidao", funcao: "Violão" })).toBe("Esta pessoa não está apta para a função Violão.");
  });
});

describe("lerAvisos", () => {
  it("aceita avisos bem formados e ignora o resto", () => {
    const alertas = lerAlertas([
      { tipo: "outro_ministerio", ministerio: "A", evento: "B", horario: "09:00" },
      { tipo: "sem_aptidao", funcao: "Vocal" },
      { tipo: "desconhecido" },
      { tipo: "sem_aptidao" },
      null,
      "texto",
    ]);
    expect(alertas).toHaveLength(2);
  });
  it("entrada que não é lista vira lista vazia", () => {
    expect(lerAlertas(null)).toEqual([]);
    expect(lerAlertas({})).toEqual([]);
  });

  it("aviso de disponibilidade (004): lê e escreve em português", () => {
    const alertas = lerAlertas([
      { tipo: "sem_disponibilidade", resposta: "indisponivel" },
      { tipo: "sem_disponibilidade", resposta: "sem_resposta" },
      { tipo: "sem_disponibilidade", resposta: "disponivel" },
      { tipo: "sem_disponibilidade" },
    ]);
    expect(alertas).toHaveLength(2);
    expect(textoDoAlerta(alertas[0])).toBe("Esta pessoa marcou que está indisponível nesta data.");
    expect(textoDoAlerta(alertas[1])).toBe("Esta pessoa ainda não respondeu sobre esta data.");
  });
});

describe("aviso de limite obrigatório do Louvor (005)", () => {
  it("lê e escreve em português, citando a pessoa e a exceção feita pelo líder", () => {
    const [vocal3, acumulo] = lerAlertas([
      { tipo: "limite_regra", regra: "vocal3_complementar", pessoaId: "p1", pessoa: "Pessoa 01" },
      { tipo: "limite_regra", regra: "uma_funcao_por_culto", pessoaId: "p2", pessoa: "Pessoa 02" },
      { tipo: "limite_regra", regra: "Regra Inventada!", pessoaId: "p3", pessoa: "Pessoa 03" },
      { tipo: "limite_regra", regra: "vocal3_complementar", pessoa: "sem id" },
    ]);
    expect(textoDoAlerta(vocal3)).toMatch(/Pessoa 01 tem Vocal 3 como função e já foi escalada neste mês/);
    expect(textoDoAlerta(vocal3)).toMatch(/exceção feita por você/);
    expect(textoDoAlerta(acumulo)).toMatch(/Pessoa 02 ficaria com duas vagas neste culto/);
    // 006: o código pode ser o de um limite criado pelo líder (letras minúsculas, números e sublinhado);
    // um código fora desse formato continua sendo recusado.
    expect(lerAlertas([{ tipo: "limite_regra", regra: "Regra Inventada!", pessoaId: "p3", pessoa: "x" }])).toEqual([]);
    expect(lerAlertas([{ tipo: "limite_regra", regra: "limite_funcao_1", pessoaId: "p3", pessoa: "x", funcao: "Áudio", maximo: 2 }]))
      .toEqual([{ tipo: "limite_regra", regra: "limite_funcao_1", pessoaId: "p3", pessoa: "x", funcao: "Áudio", maximo: 2 }]);
  });
});

describe("avisos do culto (031)", () => {
  const outra = { ministerio: "Recepção", evento: "Culto da noite", horario: "19:30:00" };
  it("outra equipe no mesmo culto pede atenção e diz qual", () => {
    expect(textoDoAlerta({ tipo: "outra_equipe_no_culto", ...outra })).toContain("outra equipe neste mesmo culto: Recepção");
  });
  it("outro culto no mesmo dia é só informação, com o horário", () => {
    const t = textoDoAlerta({ tipo: "outro_culto_no_dia", ...outra });
    expect(t).toContain("Para saber");
    expect(t).toContain("19:30");
  });
  it("lê os dois tipos vindos do banco e descarta o incompleto", () => {
    expect(lerAlertas([{ tipo: "outra_equipe_no_culto", ...outra }, { tipo: "outro_culto_no_dia", ...outra }, { tipo: "outro_culto_no_dia" }])).toHaveLength(2);
  });
});
