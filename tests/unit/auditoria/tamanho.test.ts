// Auditoria (009): tamanho do código e peso de contexto. "Peso de contexto" é o que é preciso LER para
// fazer uma tarefa típica; aqui só se testa a soma (arquivos, linhas, bytes e tokens estimados) sobre
// uma árvore FICTÍCIA em memória. Os tokens são só uma estimativa para comparar (caracteres ÷ 4).
import { describe, expect, it } from "vitest";
import {
  LIMITE_LINHAS_GUIA,
  compararLeitura,
  contarLinhas,
  guiaDentroDoLimite,
  maioresArquivos,
  pesoDeLeitura,
  somarPorArea,
  tokensEstimados,
  totaisDe,
  type Arquivo,
  type Area,
} from "../../../scripts/auditoria/lib/tamanho";

const arquivo = (caminho: string, conteudo: string): Arquivo => ({ caminho, conteudo });
const linhas = (n: number) => Array.from({ length: n }, (_, i) => `linha ${i + 1}`).join("\n") + "\n";

describe("contarLinhas", () => {
  it.each([
    ["", 0],
    ["a", 1],
    ["a\n", 1],
    ["a\nb", 2],
    ["a\n\nb\n", 3],
  ])("%j tem %i linha(s)", (texto, esperado) => {
    expect(contarLinhas(texto)).toBe(esperado);
  });
});

describe("tokensEstimados (caracteres ÷ 4, arredondado para cima)", () => {
  it("divide por 4", () => {
    expect(tokensEstimados(400)).toBe(100);
    expect(tokensEstimados(401)).toBe(101);
    expect(tokensEstimados(0)).toBe(0);
  });
});

describe("totaisDe", () => {
  it("soma arquivos, linhas, bytes e tokens estimados", () => {
    const totais = totaisDe([arquivo("a.ts", "linha1\nlinha2\n"), arquivo("b.ts", "abc")]);
    expect(totais).toEqual({ arquivos: 2, linhas: 3, bytes: 17, tokensEstimados: 5 });
  });

  it("bytes contam UTF-8 (acentos ocupam 2), tokens contam caracteres", () => {
    const totais = totaisDe([arquivo("a.md", "ação")]);
    expect(totais.bytes).toBe(6);
    expect(totais.tokensEstimados).toBe(1); // 4 caracteres ÷ 4
  });

  it("lista vazia dá tudo zero", () => {
    expect(totaisDe([])).toEqual({ arquivos: 0, linhas: 0, bytes: 0, tokensEstimados: 0 });
  });
});

describe("somarPorArea", () => {
  const arvore = [
    arquivo("src/lib/escalas/a.ts", linhas(10)),
    arquivo("src/lib/escalas/b.ts", linhas(5)),
    arquivo("src/lib/louvor/c.ts", linhas(7)),
    arquivo("tests/unit/escalas-x.test.ts", linhas(3)),
    arquivo("docs/leia.md", linhas(2)),
  ];
  const areas: Area[] = [
    { nome: "escalas", prefixos: ["src/lib/escalas/", "tests/unit/escalas"] },
    { nome: "louvor", prefixos: ["src/lib/louvor/"] },
  ];

  it("soma cada arquivo na área do seu prefixo", () => {
    const porArea = somarPorArea(arvore, areas);
    expect(porArea.escalas.arquivos).toBe(3);
    expect(porArea.escalas.linhas).toBe(18);
    expect(porArea.louvor.arquivos).toBe(1);
    expect(porArea.louvor.linhas).toBe(7);
  });

  it("o que não casa com nenhuma área vai para 'outros' (nada some da conta)", () => {
    const porArea = somarPorArea(arvore, areas);
    expect(porArea.outros.arquivos).toBe(1);
    const somaDasAreas = Object.values(porArea).reduce((s, t) => s + t.arquivos, 0);
    expect(somaDasAreas).toBe(arvore.length);
  });

  it("um arquivo vale para uma só área: a primeira declarada que casa", () => {
    const duas: Area[] = [
      { nome: "primeira", prefixos: ["src/"] },
      { nome: "segunda", prefixos: ["src/lib/"] },
    ];
    const porArea = somarPorArea([arquivo("src/lib/x.ts", "x")], duas);
    expect(porArea.primeira.arquivos).toBe(1);
    expect(porArea.segunda.arquivos).toBe(0);
  });
});

describe("pesoDeLeitura e compararLeitura (caminho de leitura de uma tarefa típica)", () => {
  const arvore = [
    arquivo("README.md", "x".repeat(400)), // 100 tokens
    arquivo("specs/001-a/spec.md", "x".repeat(800)), // 200
    arquivo("specs/001-a/plan.md", "x".repeat(1200)), // 300
    arquivo("src/lib/escalas/regra.ts", "x".repeat(400)), // 100
    arquivo("docs/estrutura.md", "x".repeat(200)), // 50
  ];

  it("aceita arquivos e pastas (terminadas em /) e soma cada arquivo uma só vez", () => {
    const peso = pesoDeLeitura(arvore, ["README.md", "specs/001-a/", "specs/001-a/spec.md"]);
    expect(peso.arquivos).toBe(3);
    expect(peso.tokensEstimados).toBe(600);
  });

  it("aceita prefixo terminado em * (ex.: as migrações de uma data)", () => {
    const peso = pesoDeLeitura(
      [arquivo("supabase/migrations/20261123_a.sql", "x".repeat(40)), arquivo("supabase/migrations/20261124_b.sql", "x".repeat(40))],
      ["supabase/migrations/20261123*"],
    );
    expect(peso.arquivos).toBe(1);
    expect(peso.ausentes).toEqual([]);
  });

  it("lista os caminhos que não existem em vez de fingir que pesam zero em silêncio", () => {
    const peso = pesoDeLeitura(arvore, ["README.md", "docs/nao-existe.md"]);
    expect(peso.ausentes).toEqual(["docs/nao-existe.md"]);
    expect(peso.arquivos).toBe(1);
  });

  it("compara o caminho 'antes' com o 'depois' e calcula a redução", () => {
    const tarefa = {
      nome: "alterar-regra-de-escala",
      descricao: "Alterar uma regra de escala",
      antes: ["README.md", "specs/001-a/", "src/lib/escalas/"],
      depois: ["docs/estrutura.md", "src/lib/escalas/regra.ts"],
    };
    const r = compararLeitura(arvore, tarefa);
    expect(r.antes.tokensEstimados).toBe(700);
    expect(r.depois.tokensEstimados).toBe(150);
    expect(r.reducaoPercentual).toBeCloseTo(78.57, 1);
  });

  it("redução é null quando o 'antes' pesa zero (sem base para o percentual)", () => {
    const r = compararLeitura([], { nome: "x", descricao: "x", antes: ["nada.md"], depois: [] });
    expect(r.reducaoPercentual).toBeNull();
  });
});

describe("guiaDentroDoLimite", () => {
  it("o guia curto tem no máximo 150 linhas", () => {
    expect(LIMITE_LINHAS_GUIA).toBe(150);
    expect(guiaDentroDoLimite(linhas(150))).toEqual({ aprovado: true, linhas: 150 });
  });

  it("acima de 150 linhas é reprovado", () => {
    expect(guiaDentroDoLimite(linhas(151))).toEqual({ aprovado: false, linhas: 151 });
  });
});

describe("maioresArquivos", () => {
  it("ordena do maior para o menor em linhas, desempata pelo caminho e corta em n", () => {
    const lista = [
      arquivo("b.ts", linhas(5)),
      arquivo("a.ts", linhas(5)),
      arquivo("c.ts", linhas(9)),
      arquivo("d.ts", linhas(1)),
    ];
    expect(maioresArquivos(lista, 3)).toEqual([
      { caminho: "c.ts", linhas: 9 },
      { caminho: "a.ts", linhas: 5 },
      { caminho: "b.ts", linhas: 5 },
    ]);
  });
});
