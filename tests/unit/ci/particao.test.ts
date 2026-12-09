import { describe, expect, it } from "vitest";
import { particionar } from "../../../scripts/ci/lib/escopo.mjs";
import { lerDuracoes, listarE2e } from "../../../scripts/ci/lib/arquivos.mjs";

describe("particionar", () => {
  const duracoes = { padrao_segundos: 30, arquivos: { a: 100, b: 90, c: 80, d: 20, e: 10 } };

  it("cada arquivo aparece exatamente uma vez", () => {
    const f = particionar(["a", "b", "c", "d", "e"], duracoes);
    expect(f.flatMap((x: { arquivos: string[] }) => x.arquivos).sort()).toEqual(["a", "b", "c", "d", "e"]);
  });
  it("usa 1 fragmento quando pouco tempo e não cria fragmento vazio", () => {
    const f = particionar(["d", "e"], duracoes);
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ fragmento: 1, total: 1, estimativa: 30 });
  });
  it("equilibra por duração, não por quantidade", () => {
    const f = particionar(["a", "b", "c", "d", "e"], duracoes, { alvo: 100 });
    const tempos = f.map((x: { estimativa: number }) => x.estimativa);
    expect(Math.max(...tempos) - Math.min(...tempos)).toBeLessThanOrEqual(40);
  });
  it("arquivo sem duração conhecida entra com o peso padrão", () => {
    const f = particionar(["novo.spec.ts"], duracoes);
    expect(f[0].arquivos).toEqual(["novo.spec.ts"]);
    expect(f[0].estimativa).toBe(30);
  });
  it("sem arquivos, sem fragmentos; nunca passa do máximo", () => {
    expect(particionar([], duracoes)).toEqual([]);
    const muitos = Array.from({ length: 50 }, (_, i) => `x${i}`);
    expect(particionar(muitos, { padrao_segundos: 60, arquivos: {} }, { max: 4 })).toHaveLength(4);
  });
  it("é determinístico", () => {
    const entrada = ["c", "a", "e", "b", "d"];
    expect(particionar(entrada, duracoes)).toEqual(particionar([...entrada].reverse(), duracoes));
  });
});

describe("a suíte real", () => {
  it("a divisão completa cobre todos os e2e e fica equilibrada (≤ 20%)", () => {
    const todos = listarE2e();
    const duracoes = lerDuracoes();
    const f = particionar(todos, duracoes);
    expect(f.flatMap((x: { arquivos: string[] }) => x.arquivos).sort()).toEqual([...todos].sort());
    const tempos = f.map((x: { estimativa: number }) => x.estimativa);
    expect((Math.max(...tempos) - Math.min(...tempos)) / Math.max(...tempos)).toBeLessThanOrEqual(0.2);
  });
});
