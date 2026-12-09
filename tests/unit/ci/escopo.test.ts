import { describe, expect, it } from "vitest";
import {
  casa,
  classificar,
  decidirEscopo,
  podeReaproveitar,
  resumoMarkdown,
} from "../../../scripts/ci/lib/escopo.mjs";
import { caminhosDoDiff } from "../../../scripts/ci/decidir-escopo.mjs";

// Mapa pequeno e fictício: o que se prova aqui é a REGRA de decisão, não o conteúdo do mapa real
// (o mapa real é conferido em mapa.test.ts).
const mapa = {
  fumaca: ["tests/e2e/entrar.spec.ts"],
  globais: ["supabase/migrations/", "package.json", "src/components/casco/", ".github/"],
  semEfeito: ["docs/", "tests/unit/"],
  areas: [
    { nome: "estudos", obrigatoria: false, codigo: ["src/lib/estudos/"], e2e: ["tests/e2e/estudos-*.spec.ts"] },
    { nome: "quiz", obrigatoria: true, codigo: ["src/lib/quiz/"], e2e: ["tests/e2e/quiz-*.spec.ts"] },
  ],
};
const todosE2e = [
  "tests/e2e/entrar.spec.ts",
  "tests/e2e/estudos-leitura.spec.ts",
  "tests/e2e/estudos-gestao.spec.ts",
  "tests/e2e/quiz-responder.spec.ts",
];
const pr = (arquivos: string[] | null, extra = {}) =>
  decidirEscopo({ evento: "pull_request", destino: "develop", rotulos: [], arquivos, mapa, todosE2e, ...extra });

describe("casa (padrões do mapa)", () => {
  it("pasta e prefixo", () => {
    expect(casa("src/lib/estudos/", "src/lib/estudos/editor.ts")).toBe(true);
    expect(casa("src/components/ItemInformativo.", "src/components/ItemInformativoPublico.tsx")).toBe(false);
    expect(casa("src/components/Botao", "src/components/BotaoGoogle.tsx")).toBe(true);
  });
  it("curinga * não atravessa pasta e ** atravessa", () => {
    expect(casa("tests/e2e/estudos-*.spec.ts", "tests/e2e/estudos-leitura.spec.ts")).toBe(true);
    expect(casa("tests/e2e/estudos-*.spec.ts", "tests/e2e/ajuda/estudos-x.spec.ts")).toBe(false);
    expect(casa("tests/**/*.ts", "tests/e2e/ajuda/x.ts")).toBe(true);
  });
  it("parênteses e colchetes são literais", () => {
    expect(casa("src/app/(app)/estudos/[id]/", "src/app/(app)/estudos/[id]/page.tsx")).toBe(true);
  });
});

describe("decidirEscopo: o que SEMPRE roda tudo", () => {
  it("push em develop e em main", () => {
    expect(decidirEscopo({ evento: "push", destino: "develop", arquivos: ["docs/a.md"], mapa, todosE2e }).completa).toBe(true);
    expect(decidirEscopo({ evento: "push", destino: "main", arquivos: [], mapa, todosE2e }).completa).toBe(true);
  });
  it("PR para main, mesmo só com documentação", () => {
    expect(pr(["docs/a.md"], { destino: "main" }).completa).toBe(true);
  });
  it("rótulo suite-completa", () => {
    const d = pr(["src/lib/estudos/a.ts"], { rotulos: ["outra", "suite-completa"] });
    expect(d.completa).toBe(true);
    expect(d.motivo).toContain("suite-completa");
  });
  it.each([
    ["migração", "supabase/migrations/20261209120000_x.sql"],
    ["dependências", "package.json"],
    ["casco compartilhado", "src/components/casco/Menu.tsx"],
    ["a própria CI", ".github/workflows/ci.yml"],
  ])("mudança que afeta tudo: %s", (_nome, arquivo) => {
    const d = pr(["src/lib/estudos/a.ts", arquivo]);
    expect(d.completa).toBe(true);
    expect(d.motivo).toContain(arquivo);
    expect(d.e2e).toEqual([...todosE2e].sort());
  });
  it("arquivo que o mapa não reconhece nunca reduz o que roda", () => {
    const d = pr(["src/lib/estudos/a.ts", "src/lib/nova-area/x.ts"]);
    expect(d.completa).toBe(true);
    expect(d.motivo).toContain("fora do mapa");
  });
  it("não conseguir listar os arquivos (nulo ou vazio) roda tudo", () => {
    expect(pr(null).completa).toBe(true);
    expect(pr([]).completa).toBe(true);
  });
});

describe("decidirEscopo: PR parcial para develop", () => {
  it("uma área: fumaça + e2e da área", () => {
    const d = pr(["src/lib/estudos/editor.ts"]);
    expect(d.completa).toBe(false);
    expect(d.areas).toEqual(["estudos"]);
    expect(d.e2e).toEqual(["tests/e2e/entrar.spec.ts", "tests/e2e/estudos-gestao.spec.ts", "tests/e2e/estudos-leitura.spec.ts"]);
  });
  it("duas áreas, sem repetir arquivo", () => {
    const d = pr(["src/lib/estudos/a.ts", "src/lib/quiz/b.ts", "src/lib/quiz/c.ts"]);
    expect(d.areas).toEqual(["estudos", "quiz"]);
    expect(new Set(d.e2e).size).toBe(d.e2e.length);
    expect(d.e2e).toContain("tests/e2e/quiz-responder.spec.ts");
  });
  it("área de teste obrigatório tocada roda os testes dela", () => {
    expect(pr(["src/lib/quiz/pontuacao.ts"]).e2e).toContain("tests/e2e/quiz-responder.spec.ts");
  });
  it("só documentação e testes que rodam sempre: só a fumaça", () => {
    const d = pr(["docs/estrutura.md", "tests/unit/x.test.ts"]);
    expect(d.completa).toBe(false);
    expect(d.e2e).toEqual(["tests/e2e/entrar.spec.ts"]);
  });
  it("alterar o próprio teste e2e de uma área roda a área", () => {
    expect(pr(["tests/e2e/quiz-responder.spec.ts"]).areas).toEqual(["quiz"]);
  });
  it("renomear conta os dois caminhos", () => {
    const caminhos = caminhosDoDiff("R095\tsrc/lib/velho/x.ts\tsrc/lib/estudos/x.ts\nM\tdocs/a.md\nD\tsrc/lib/quiz/y.ts");
    expect(caminhos).toEqual(["src/lib/velho/x.ts", "src/lib/estudos/x.ts", "docs/a.md", "src/lib/quiz/y.ts"]);
    expect(pr(caminhos).completa).toBe(true); // `src/lib/velho/` não existe no mapa
  });
});

describe("classificar: global vence área", () => {
  it("padrão global dentro de uma pasta de área", () => {
    const m = { ...mapa, areas: [{ nome: "x", codigo: ["src/components/"], e2e: [] }] };
    expect(classificar("src/components/casco/A.tsx", m).tipo).toBe("global");
  });
});

describe("resumoMarkdown", () => {
  it("diz as áreas e o motivo", () => {
    const d = pr(["src/lib/quiz/a.ts"]);
    const texto = resumoMarkdown({ decisao: d, mapa, fragmentos: [{ fragmento: 1, total: 1, arquivos: d.e2e, estimativa: 60 }] });
    expect(texto).toContain("Área quiz (teste obrigatório da constituição)");
    expect(texto).toContain("estudos");
    expect(texto).toContain("suite-completa");
  });
});

describe("podeReaproveitar (push em main)", () => {
  const pr1 = { base: "main", verde: true, arvoreHead: "abc" };
  it("árvore igual + PR para main verde", () => expect(podeReaproveitar({ arvoreAtual: "abc", prs: [pr1] })).toBe(true));
  it("árvore diferente", () => expect(podeReaproveitar({ arvoreAtual: "xyz", prs: [pr1] })).toBe(false));
  it("PR para develop (só por área) não vale", () => expect(podeReaproveitar({ arvoreAtual: "abc", prs: [{ ...pr1, base: "develop" }] })).toBe(false));
  it("PR não verde", () => expect(podeReaproveitar({ arvoreAtual: "abc", prs: [{ ...pr1, verde: false }] })).toBe(false));
  it("sem árvore ou sem PR: roda tudo", () => {
    expect(podeReaproveitar({ arvoreAtual: "", prs: [pr1] })).toBe(false);
    expect(podeReaproveitar({ arvoreAtual: "abc", prs: [] })).toBe(false);
  });
});
