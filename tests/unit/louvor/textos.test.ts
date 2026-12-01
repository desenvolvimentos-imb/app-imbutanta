// T067: textos em pt-BR das preferências que cederam e dos motivos de vaga em aberto. Regra de ouro:
// quem não respondeu nunca é descrito como indisponível.
import { describe, expect, it } from "vitest";
import { listarNomes, motivoComposicaoNaoFormada, motivoDaVaga, textoDaFlexibilizacao, textoDaLimitacao } from "@/lib/louvor/textos";
import type { Flexibilizacao } from "@/lib/louvor/tipos";

const nome = (id: string) => ({ a: "Pessoa 01", b: "Pessoa 02" }[id] ?? id);
const f = (codigo: Flexibilizacao["codigo"], dados: Flexibilizacao["dados"], pessoaId: string | null = "a", data: string | null = "2026-11-15"): Flexibilizacao =>
  ({ codigo, data, pessoaId, dados });

describe("textos das limitações", () => {
  it("a forma 'DD/MM, Vaga: motivo' da spec", () => {
    expect(textoDaLimitacao("2026-11-15", "Bateria", motivoDaVaga({ tipo: "sem_disponivel" }))).toBe("15/11, Bateria: nenhuma pessoa apta e disponível");
  });
  it("sem aptidão e sem disponível são frases diferentes", () => {
    expect(motivoDaVaga({ tipo: "sem_apto" })).toMatch(/aptidão/);
    expect(motivoDaVaga({ tipo: "sem_disponivel" })).not.toMatch(/indispon/);
  });
  it("lista os bloqueios com os nomes", () => {
    const m = motivoDaVaga({ tipo: "bloqueadas", quantidade: 2, causas: [
      { codigo: "limite_maximo", nomes: ["Pessoa 01"] },
      { codigo: "dependencia", nomes: ["Pessoa 02"], requeridas: ["Pessoa 03"] },
    ] });
    expect(m).toContain("2 pessoas aptas e disponíveis");
    expect(m).toContain("Pessoa 01 já atingiu o limite máximo");
    expect(m).toContain("Pessoa 02 depende de Pessoa 03");
  });
  it("composição não formada diz quem faltou", () => {
    expect(motivoComposicaoNaoFormada(1, 0)).toContain("1 vocal masculino");
    expect(motivoComposicaoNaoFormada(0, 2)).toContain("2 vocais femininos");
  });
  it("listarNomes: 'A', 'A e B', 'A, B e C' e 'A, B, C e mais N'", () => {
    expect(listarNomes(["A"])).toBe("A");
    expect(listarNomes(["A", "B"])).toBe("A e B");
    expect(listarNomes(["A", "B", "C"])).toBe("A, B e C");
    expect(listarNomes(["A", "B", "C", "D", "E"])).toBe("A, B, C e mais 2");
  });
});

describe("textos das preferências que cederam", () => {
  it("acima do limite: cita a participação, o limite, a data e a justificativa", () => {
    const t = textoDaFlexibilizacao(f("acima_do_limite", { participacao: 3, limite: 2, motivo: "vaga_principal", vaga: "Bateria" }), nome);
    expect(t).toBe("Pessoa 01: 3ª participação no mês (o limite é 2) em 15/11, necessária para preencher a vaga de Bateria.");
    expect(textoDaFlexibilizacao(f("acima_do_limite", { participacao: 3, limite: 2, motivo: "audio_minimo", vaga: "Áudio 1" }), nome)).toMatch(/ao menos uma pessoa no Áudio/);
  });
  it("família separada: cada motivo tem frase, e 'sem resposta' nunca vira 'indisponível'", () => {
    const base = { grupo: "Família Exemplo", escalados: ["Pessoa 01"] };
    expect(textoDaFlexibilizacao(f("familia_separada", { ...base, motivo: "indisponivel" }, "b"), nome)).toContain("marcou indisponível");
    const semResposta = textoDaFlexibilizacao(f("familia_separada", { ...base, motivo: "sem_resposta" }, "b"), nome);
    expect(semResposta).toContain("não marcou disponibilidade");
    expect(semResposta).not.toMatch(/marcou indispon/);
    expect(textoDaFlexibilizacao(f("familia_separada", { ...base, motivo: "sem_funcao" }, "b"), nome)).toMatch(/função adequada/);
    expect(textoDaFlexibilizacao(f("familia_separada", { ...base, motivo: "equilibrio" }, "b"), nome)).toMatch(/equilíbrio/);
  });
  it("Áudio incompleto e requerida sem dependente", () => {
    expect(textoDaFlexibilizacao(f("audio_incompleto", { preenchidas: 1, desejado: 2 }, null), nome)).toBe("Áudio com uma pessoa em 15/11 (o desejado é 2).");
    expect(textoDaFlexibilizacao(f("audio_incompleto", { preenchidas: 0, desejado: 2 }, null), nome)).toMatch(/nenhuma pessoa/);
    const t = textoDaFlexibilizacao(f("requerida_sem_dependente", { dependente: "Pessoa 02", motivo: "sem_vaga_audio" }), nome);
    expect(t).toBe("Pessoa 01 escalada(o) sem Pessoa 02 em 15/11: não havia vaga livre no Áudio.");
    expect(textoDaFlexibilizacao(f("requerida_sem_dependente", { dependente: "Pessoa 02", motivo: "sem_resposta" }), nome)).not.toMatch(/marcou indispon/);
  });
});
