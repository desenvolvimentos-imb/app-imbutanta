import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// T021 (SC-001): o atalho da Bíblia aparece em TODO casco logado. Teste de fonte: quem monta um casco precisa usar `AtalhoBiblia`,
// e o atalho aponta só para `/biblia` (a permissão da rota é de `permissoes.ts`, coberta em biblia-acesso.test.ts).
const ler = (caminho: string) => readFileSync(join(process.cwd(), caminho), "utf8");

describe("atalho da Bíblia nos cascos logados", () => {
  it.each([
    ["CabecalhoApp (conta aprovada: Início, abas e telas internas)", "src/components/casco/CabecalhoApp.tsx", /<AtalhoBiblia\s*\/>/],
    ["CascoSimples (Meus dados sem conta aprovada)", "src/components/casco/CascoSimples.tsx", /<AtalhoBiblia\s*\/>/],
    ["TelaSituacao (aguardando, recusado, acesso removido, completar cadastro)", "src/components/TelaSituacao.tsx", /href="\/biblia"/],
  ])("%s", (_nome, arquivo, padrao) => {
    expect(ler(arquivo)).toMatch(padrao);
  });

  it("o atalho leva a /biblia, tem nome acessível e não repete rota", () => {
    const fonte = ler("src/components/casco/AtalhoBiblia.tsx");
    expect(fonte).toContain("href={BIBLIA}");
    expect(fonte).toContain('<span className="sr-only">Bíblia</span>');
    expect(ler("src/lib/auth/permissoes.ts")).toContain('export const BIBLIA = "/biblia"');
  });

  it("todo layout logado usa um dos cascos que têm o atalho", () => {
    expect(ler("src/app/(app)/layout.tsx")).toContain("CascoApp");
    const titular = ler("src/app/(titular)/layout.tsx");
    expect(titular).toContain("CascoApp");
    expect(titular).toContain("CascoSimples");
    expect(ler("src/app/(situacao)/layout.tsx")).not.toMatch(/<header|<nav/);
  });
});
