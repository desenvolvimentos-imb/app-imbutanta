// T026 (RF-015): o cache da imagem pública, somado, não passa de 5 minutos. É o único dado guardado em cache
// da página pública; a lista e a leitura são dinâmicas.
import { describe, expect, it } from "vitest";
import { CACHE_CONTROL_IMAGEM_PUBLICA, TEMPO_MAXIMO_DE_CACHE_SEGUNDOS } from "@/lib/informativos/publicas";

describe("cache da imagem pública", () => {
  it("é exatamente o combinado", () => {
    expect(CACHE_CONTROL_IMAGEM_PUBLICA).toBe("public, max-age=60, s-maxage=240");
  });

  it("max-age + s-maxage não passa do teto de 300 s", () => {
    const maxAge = Number(/max-age=(\d+)/.exec(CACHE_CONTROL_IMAGEM_PUBLICA)?.[1]);
    const sMaxAge = Number(/s-maxage=(\d+)/.exec(CACHE_CONTROL_IMAGEM_PUBLICA)?.[1]);
    expect(TEMPO_MAXIMO_DE_CACHE_SEGUNDOS).toBe(300);
    expect(maxAge + sMaxAge).toBeLessThanOrEqual(TEMPO_MAXIMO_DE_CACHE_SEGUNDOS);
  });

  it("nenhum valor de cache declarado é maior que 300 s, nem há 'immutable' ou 'stale-while-revalidate'", () => {
    for (const n of CACHE_CONTROL_IMAGEM_PUBLICA.match(/\d+/g) ?? []) expect(Number(n)).toBeLessThanOrEqual(300);
    expect(CACHE_CONTROL_IMAGEM_PUBLICA).not.toMatch(/immutable|stale-while-revalidate/);
  });
});
