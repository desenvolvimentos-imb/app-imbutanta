// Cobertura dos esqueletos (funcionalidade 023): toda tela da área logada tem uma forma de esqueleto que combina com o que ela mostra,
// e NENHUM `loading.tsx` existe em `src/app` (um `loading.tsx` faria o Next responder 200 onde as telas devem responder 404; o esqueleto
// é desenhado pelo navegador, ver `forma-esqueleto.ts`). Os arquivos de rota são lidos do disco: tela nova entra aqui sozinha.
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formaDoEsqueleto, type FormaDoEsqueleto } from "@/lib/navegacao/forma-esqueleto";

const RAIZ = path.resolve(__dirname, "../../src/app");

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = path.join(dir, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho];
  });
}

/** `(app)/ministerios/[id]/escalas/page.tsx` → `/ministerios/abc/escalas`. */
const endereco = (arquivo: string) =>
  "/" +
  path
    .relative(RAIZ, path.dirname(arquivo))
    .split(path.sep)
    .filter((parte) => !/^\(.*\)$/.test(parte))
    .map((parte) => (/^\[.*\]$/.test(parte) ? "abc123" : parte))
    .join("/");

const todos = arquivos(RAIZ);

describe("esqueleto por tela", () => {
  it("nenhum loading.tsx em src/app (quebraria o 404 de verdade)", () => {
    expect(todos.filter((f) => path.basename(f) === "loading.tsx").map((f) => path.relative(RAIZ, f))).toEqual([]);
  });

  const telas = todos.filter((f) => f.includes(`${path.sep}(app)${path.sep}`) && path.basename(f) === "page.tsx");
  it("há telas a conferir", () => expect(telas.length).toBeGreaterThan(40));

  it.each(telas.map((f) => endereco(f)))("%s tem uma forma válida", (url) => {
    expect(["cartoes", "tabela", "leitura", "formulario", "numeros"]).toContain(formaDoEsqueleto(url));
  });

  const ESPERADO: Array<[string, FormaDoEsqueleto]> = [
    ["/inicio", "cartoes"],
    ["/estudos", "cartoes"],
    ["/estudos/arquivados", "cartoes"],
    ["/estudos/meu-progresso", "cartoes"],
    ["/estudos/trilhas", "cartoes"],
    ["/estudos/abc123", "leitura"],
    ["/estudos/abc123/quiz", "formulario"],
    ["/estudos/trilhas/abc123", "leitura"],
    ["/estudos/gerenciar", "cartoes"],
    ["/estudos/gerenciar/novo", "formulario"],
    ["/estudos/gerenciar/abc123", "formulario"],
    ["/avisos", "cartoes"],
    ["/avisos/abc123", "leitura"],
    ["/avisos/gerenciar/novo", "formulario"],
    ["/notificacoes", "cartoes"],
    ["/notificacoes/abc123", "leitura"],
    ["/minhas-escalas", "cartoes"],
    ["/pedidos-de-troca", "cartoes"],
    ["/disponibilidade", "cartoes"],
    ["/meus-ministerios", "cartoes"],
    ["/ministerios", "cartoes"],
    ["/ministerios/novo", "formulario"],
    ["/ministerios/abc123", "cartoes"],
    ["/ministerios/abc123/equipe", "tabela"],
    ["/ministerios/abc123/ajustes", "formulario"],
    ["/ministerios/abc123/resultado", "tabela"],
    ["/ministerios/abc123/escalas/nova", "formulario"],
    ["/ministerios/abc123/louvor/gerar", "formulario"],
    ["/aprovacoes", "cartoes"],
    ["/usuarios", "tabela"],
    ["/relatorios", "numeros"],
    ["/conta", "formulario"],
    ["/conta/notificacoes", "formulario"],
    ["/meus-dados", "formulario"],
    ["/estudos?busca=amor", "cartoes"],
    ["/relatorios/", "numeros"],
  ];
  it.each(ESPERADO)("%s → %s", (url, forma) => expect(formaDoEsqueleto(url)).toBe(forma));
});

describe("formas de esqueleto da agenda (024)", () => {
  it.each([
    ["/agenda", "cartoes"],
    ["/agenda/gerenciar", "tabela"],
    ["/agenda/gerenciar/novo", "formulario"],
    ["/agenda/gerenciar/abc", "formulario"],
    ["/agenda/abc", "leitura"],
  ])("%s → %s", (caminho, forma) => {
    expect(formaDoEsqueleto(caminho)).toBe(forma);
  });
});
