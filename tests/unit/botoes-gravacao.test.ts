// Botões que gravam (funcionalidade 023): todo envio passa por `BotaoEnviar` ou `BotaoDeAcao`, que mostram o indicador, o verbo do que
// acontece, mantêm a largura e ignoram segundo toque. Este teste barra o caminho antigo: um `<button type="submit">` solto (sem nada
// disso) e o texto genérico "Aguarde...". Botões de buscas e filtros (formulários que só LEEM e navegam) ficam na lista de exceções.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = path.resolve(__dirname, "../../src");
const SEM_GRAVACAO = [
  "components/BuscaEstudos.tsx", // busca (GET)
  "components/BuscaPessoa.tsx", // busca (GET)
  "components/historico/FiltrosDoHistorico.tsx", // filtros do histórico (GET: só lê e navega)
  "app/(app)/agenda/gerenciar/page.tsx", // busca da gestão da agenda (GET)
  "components/BotaoBaixar.tsx", // baixar uma cópia (tem o próprio aria-busy)
  "components/resultado/VisoesDoResultado.tsx", // "Ver o mês" (GET)
  "app/(app)/estudos/trilhas/gerenciar/novo/page.tsx", // "Continuar": escolhe o escopo e segue para o formulário (GET)
  "components/biblia/LeitorBiblia.tsx", // "Abrir o livro" (só em <noscript>): escolhe o livro e navega (GET, só lê)
];
const COMPONENTES_DO_PADRAO = ["components/Botao.tsx", "components/BotaoDeAcao.tsx"];

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = path.join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.tsx$/.test(nome) ? [caminho] : [];
  });
}
const rel = (f: string) => path.relative(RAIZ, f).split(path.sep).join("/");
const todos = arquivos(RAIZ);

describe("botões que gravam", () => {
  it("nenhum <button type=\"submit\"> solto fora das exceções de busca", () => {
    const soltos = todos
      .filter((f) => !COMPONENTES_DO_PADRAO.includes(rel(f)) && !SEM_GRAVACAO.includes(rel(f)))
      .filter((f) => /<button[^>]*type="submit"|<button\s*\n[^>]*\n?\s*type="submit"/.test(readFileSync(f, "utf-8")))
      .map(rel);
    expect(soltos, "use BotaoEnviar (formulário) ou BotaoDeAcao (useTransition/estado) em vez de <button type=submit>").toEqual([]);
  });

  it("nenhum botão diz \"Aguarde\": o texto diz o que acontece (Salvando..., Publicando...)", () => {
    const culpados = todos.filter((f) => /["'`>]Aguarde[….]/.test(readFileSync(f, "utf-8"))).map(rel);
    expect(culpados).toEqual([]);
  });

  it("BotaoEnviar e BotaoDeAcao mostram o indicador, mantêm a largura e barram o segundo toque", () => {
    const enviar = readFileSync(path.join(RAIZ, "components/Botao.tsx"), "utf-8");
    const acao = readFileSync(path.join(RAIZ, "components/BotaoDeAcao.tsx"), "utf-8");
    for (const fonte of [enviar, acao]) {
      expect(fonte).toContain("<Girando");
      expect(fonte).toContain("useLarguraEstavel");
      expect(fonte).toContain("aria-busy");
    }
    expect(enviar).toContain("disabled={pending || disabled}");
    expect(acao).toContain("e.preventDefault()");
  });
});
