// T012: avisos ao líder (não bloqueiam; FR-017, FR-018).
import { describe, expect, it } from "vitest";
import { lerAvisos, textoDoAviso, TEXTO_OUTRO_MINISTERIO } from "@/lib/escalas/avisos";

describe("textoDoAviso", () => {
  it("conflito com outro ministério usa a frase da especificação e mostra a outra escala", () => {
    const t = textoDoAviso({ tipo: "outro_ministerio", ministerio: "Recepção", evento: "Culto de domingo", horario: "09:00:00" });
    expect(t).toContain(TEXTO_OUTRO_MINISTERIO);
    expect(t).toContain("Recepção");
    expect(t).toContain("Culto de domingo");
    expect(t).toContain("09:00");
    expect(t).not.toContain("09:00:00");
  });
  it("falta de aptidão cita a função", () => {
    expect(textoDoAviso({ tipo: "sem_aptidao", funcao: "Violão" })).toBe("Esta pessoa não está apta para a função Violão.");
  });
});

describe("lerAvisos", () => {
  it("aceita avisos bem formados e ignora o resto", () => {
    const avisos = lerAvisos([
      { tipo: "outro_ministerio", ministerio: "A", evento: "B", horario: "09:00" },
      { tipo: "sem_aptidao", funcao: "Vocal" },
      { tipo: "desconhecido" },
      { tipo: "sem_aptidao" },
      null,
      "texto",
    ]);
    expect(avisos).toHaveLength(2);
  });
  it("entrada que não é lista vira lista vazia", () => {
    expect(lerAvisos(null)).toEqual([]);
    expect(lerAvisos({})).toEqual([]);
  });

  it("aviso de disponibilidade (004): lê e escreve em português", () => {
    const avisos = lerAvisos([
      { tipo: "sem_disponibilidade", resposta: "indisponivel" },
      { tipo: "sem_disponibilidade", resposta: "sem_resposta" },
      { tipo: "sem_disponibilidade", resposta: "disponivel" },
      { tipo: "sem_disponibilidade" },
    ]);
    expect(avisos).toHaveLength(2);
    expect(textoDoAviso(avisos[0])).toBe("Esta pessoa marcou que está indisponível nesta data.");
    expect(textoDoAviso(avisos[1])).toBe("Esta pessoa ainda não respondeu sobre esta data.");
  });
});

describe("aviso de limite obrigatório do Louvor (005)", () => {
  it("lê e escreve em português, citando a pessoa e a exceção feita pelo líder", () => {
    const [vocal3, acumulo] = lerAvisos([
      { tipo: "limite_regra", regra: "vocal3_complementar", pessoaId: "p1", pessoa: "Pessoa 01" },
      { tipo: "limite_regra", regra: "uma_funcao_por_culto", pessoaId: "p2", pessoa: "Pessoa 02" },
      { tipo: "limite_regra", regra: "Regra Inventada!", pessoaId: "p3", pessoa: "Pessoa 03" },
      { tipo: "limite_regra", regra: "vocal3_complementar", pessoa: "sem id" },
    ]);
    expect(textoDoAviso(vocal3)).toMatch(/Pessoa 01 tem Vocal 3 como função e já foi escalada neste mês/);
    expect(textoDoAviso(vocal3)).toMatch(/exceção feita por você/);
    expect(textoDoAviso(acumulo)).toMatch(/Pessoa 02 ficaria com duas vagas neste culto/);
    // 006: o código pode ser o de um limite criado pelo líder (letras minúsculas, números e sublinhado);
    // um código fora desse formato continua sendo recusado.
    expect(lerAvisos([{ tipo: "limite_regra", regra: "Regra Inventada!", pessoaId: "p3", pessoa: "x" }])).toEqual([]);
    expect(lerAvisos([{ tipo: "limite_regra", regra: "limite_funcao_1", pessoaId: "p3", pessoa: "x", funcao: "Áudio", maximo: 2 }]))
      .toEqual([{ tipo: "limite_regra", regra: "limite_funcao_1", pessoaId: "p3", pessoa: "x", funcao: "Áudio", maximo: 2 }]);
  });
});
