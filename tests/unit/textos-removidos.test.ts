// Regra de manutenção da funcionalidade 028 (RF-019 e RF-020): frases que foram tiradas de propósito não voltam, e o texto que
// explica as notificações no aparelho promete só o assunto (nada de nome nem título). Contrato: contracts/textos-e-simbolos.md.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = path.resolve(__dirname, "../../src");
const FRASES_REMOVIDAS = ["continua funcionando por inteiro", "continua funcionando pelo navegador", "você já usa o app pelo navegador"];

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = path.join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.(tsx?|css)$/.test(nome) ? [caminho] : [];
  });
}

/** Texto do arquivo em uma linha só: as quebras de linha do JSX e as entidades de aspas não atrapalham a comparação. */
const corrido = (f: string) => readFileSync(f, "utf-8").replace(/&quot;/g, '"').replace(/\s+/g, " ");

describe("frases removidas (RF-019)", () => {
  it("nenhum arquivo de src/ diz que o app 'continua funcionando' no navegador nem que 'você já usa pelo navegador'", () => {
    const achados = arquivos(RAIZ).flatMap((f) => {
      const texto = corrido(f).toLowerCase();
      return FRASES_REMOVIDAS.filter((frase) => texto.includes(frase)).map((frase) => `${path.relative(RAIZ, f)}: "${frase}"`);
    });
    expect(achados).toEqual([]);
  });
});

describe("texto antes de ativar as notificações no aparelho (RF-020)", () => {
  const TEXTO =
    'Vamos mostrar uma notificação curta na tela quando algo acontecer com você, como uma escala nova ou um pedido de troca. Ela diz só o assunto; os detalhes ficam no app. Para desligar, use "Remover".';
  const fonte = corrido(path.join(RAIZ, "components", "AtivarNotificacoesNoAparelho.tsx"));

  it("é exatamente o do contrato", () => {
    expect(fonte).toContain(TEXTO);
  });
  it("promete só o assunto e não tem marcador de nome nem de título", () => {
    expect(TEXTO).toContain("só o assunto");
    expect(TEXTO).not.toMatch(/\{|\$\{|%s|\bnome\b|\btítulo\b/i);
  });
});
