// T012: o modelo de escala do Louvor (as 11 vagas) e a ligação com as funções do ministério.
import { describe, expect, it } from "vitest";
import { MODELO_LOUVOR, normalizarNome, resolverVagas } from "@/lib/louvor/modelo-escala";

const todasAsFuncoes = ["Áudio", "Ministro de Louvor", "Vocal", "Vocal 3", "Teclado", "Bateria", "Baixo", "Guitarra", "Violão"]
  .map((nome, i) => ({ id: `f${i}`, nome }));

describe("modelo de escala do Louvor", () => {
  it("tem 11 vagas, na ordem da spec", () => {
    expect(MODELO_LOUVOR.map((v) => v.rotulo)).toEqual([
      "Áudio 1", "Áudio 2", "Ministro de Louvor", "Vocal 1", "Vocal 2", "Vocal 3",
      "Teclado", "Bateria", "Baixo", "Guitarra", "Violão",
    ]);
  });

  it("Áudio 2 e Vocal 3 são complementares; as demais, principais", () => {
    const complementares = MODELO_LOUVOR.filter((v) => !v.principal).map((v) => v.rotulo);
    expect(complementares).toEqual(["Áudio 2", "Vocal 3"]);
    expect(MODELO_LOUVOR.filter((v) => v.principal)).toHaveLength(9);
  });

  it("Vocal 1 e Vocal 2 usam a função Vocal; Vocal 3 usa a função Vocal 3", () => {
    const funcaoDe = (r: string) => MODELO_LOUVOR.find((v) => v.rotulo === r)?.funcao;
    expect(funcaoDe("Vocal 1")).toBe("Vocal");
    expect(funcaoDe("Vocal 2")).toBe("Vocal");
    expect(funcaoDe("Vocal 3")).toBe("Vocal 3");
    expect(funcaoDe("Áudio 1")).toBe("Áudio");
    expect(funcaoDe("Áudio 2")).toBe("Áudio");
  });
});

describe("resolverVagas", () => {
  it("liga as 11 vagas às funções do ministério", () => {
    const { vagas, faltando } = resolverVagas(todasAsFuncoes);
    expect(faltando).toEqual([]);
    expect(vagas).toHaveLength(11);
    expect(vagas.filter((v) => v.funcao === "Áudio").map((v) => v.funcaoId)).toEqual(["f0", "f0"]);
  });

  it("ignora funções fora do modelo, como o Cajon", () => {
    const { vagas } = resolverVagas([...todasAsFuncoes, { id: "cajon", nome: "Cajon" }]);
    expect(vagas.some((v) => v.funcaoId === "cajon")).toBe(false);
    expect(vagas).toHaveLength(11);
  });

  it("compara os nomes sem acento e sem diferenciar caixa", () => {
    const funcoes = todasAsFuncoes.map((f) => ({ ...f, nome: normalizarNome(f.nome).toUpperCase() }));
    const { faltando } = resolverVagas(funcoes);
    expect(faltando).toEqual([]);
  });

  it("lista, sem repetir, as funções do modelo que o ministério não tem", () => {
    const semAudioEBaixo = todasAsFuncoes.filter((f) => f.nome !== "Áudio" && f.nome !== "Baixo");
    expect(resolverVagas(semAudioEBaixo).faltando).toEqual(["Áudio", "Baixo"]);
  });
});

describe("normalizarNome", () => {
  it("tira acento, caixa e espaços repetidos", () => {
    expect(normalizarNome("  ÁUDIO   Principal ")).toBe("audio principal");
  });
});
