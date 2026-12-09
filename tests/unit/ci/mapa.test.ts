import { describe, expect, it } from "vitest";
import { verificarMapa } from "../../../scripts/ci/verificar-mapa.mjs";
import { lerMapa } from "../../../scripts/ci/lib/arquivos.mjs";

// O mapa real é uma parte da proteção: se um e2e novo não estiver em nenhuma área, ele nunca rodaria em PR de área.
describe("mapa de áreas (.github/mapa-de-areas.json)", () => {
  it("não tem problemas: todo e2e tem área e nenhum padrão aponta para o vazio", () => {
    expect(verificarMapa(lerMapa())).toEqual([]);
  });
  it("as áreas de teste obrigatório da constituição estão marcadas", () => {
    const obrigatorias = lerMapa().areas.filter((a: { obrigatoria: boolean }) => a.obrigatoria).map((a: { nome: string }) => a.nome);
    expect(obrigatorias).toEqual(expect.arrayContaining(["escalas", "login-papeis", "quiz"]));
  });
  it("detecta e2e sem área, padrão morto e área repetida", () => {
    const mapa = { fumaca: ["tests/e2e/entrar.spec.ts"], globais: [], semEfeito: [], areas: [{ nome: "a", codigo: ["caminho/que/nao/existe/"], e2e: [] }, { nome: "a", codigo: [], e2e: [] }] };
    const erros = verificarMapa(mapa, ["tests/e2e/entrar.spec.ts", "tests/e2e/solto.spec.ts"], ["tests/e2e/entrar.spec.ts", "tests/e2e/solto.spec.ts"]);
    expect(erros.join("\n")).toContain("área repetida: a");
    expect(erros.join("\n")).toContain("não casa nenhum arquivo");
    expect(erros.join("\n")).toContain("e2e sem área: `tests/e2e/entrar.spec.ts`");
  });
});
