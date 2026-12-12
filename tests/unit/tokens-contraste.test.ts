// Contraste dos tokens de cor (funcionalidade 021, RF-002). Lê as cores de `src/app/globals.css` (a fonte única) e calcula
// a razão de contraste pela fórmula da WCAG 2.x. Se alguém trocar uma cor por outra mais clara, o teste falha e diz qual par
// deixou de cumprir o mínimo: 4,5:1 para texto e 3:1 para texto grande e para o contorno de controles (WCAG 1.4.3 e 1.4.11).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const CSS = readFileSync(path.resolve(__dirname, "../../src/app/globals.css"), "utf-8");

/** Cores declaradas como `--color-nome: #RRGGBB;` no `@theme`. */
function lerTokens(): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const [, nome, valor] of CSS.matchAll(/--color-([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) tokens[nome] = valor.toUpperCase();
  return tokens;
}

const canal = (c: number) => {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const luminancia = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
};
/** Razão de contraste entre duas cores (1 a 21). */
export function contraste(a: string, b: string): number {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

const BRANCO = "#FFFFFF";
const tokens = lerTokens();
/** Aceita o nome de um token ou um hexadecimal literal (`#FFFFFF`). */
const cor = (ref: string) => (ref.startsWith("#") ? ref : tokens[ref]);

// [primeiro plano, fundo, mínimo, para quê]. Tabela de specs/021-nova-identidade-visual/contracts/tokens-e-estilos.md §4.
const PARES: Array<[string, string, number, string]> = [
  ["tinta", "fundo", 4.5, "texto principal sobre o fundo"],
  ["tinta", "superficie", 4.5, "texto principal sobre cartão"],
  ["tinta-suave", "fundo", 4.5, "texto de apoio sobre o fundo"],
  ["tinta-suave", "superficie", 4.5, "texto de apoio sobre cartão"],
  ["tinta-suave", "trilho", 4.5, "texto de apoio sobre o controle segmentado"],
  ["tinta-suave", "cabecalho-tabela", 4.5, "cabeçalho de tabela"],
  ["marca", "superficie", 4.5, "link e botão secundário sobre cartão"],
  ["marca", "fundo", 4.5, "link sobre o fundo"],
  ["marca", "marca-clara", 4.5, "item atual e etiqueta neutra"],
  ["marca", "trilho", 4.5, "opção atual do controle segmentado"],
  [BRANCO, "marca", 4.5, "texto do botão principal"],
  [BRANCO, "erro", 4.5, "contador de notificação nova"],
  ["sobre-marca", "marca", 4.5, "texto de apoio no cartão de destaque"],
  ["sobre-marca-rotulo", "marca", 4.5, "rótulo no cartão de destaque"],
  ["texto-sobre-logo", "marca-logo", 4.5, "texto sobre a faixa da logo"],
  ["atencao-texto", "atencao-fundo", 4.5, "pendência e notificação temporário"],
  ["sucesso-texto", "sucesso-fundo", 4.5, "confirmada e acertou"],
  ["erro", "superficie", 4.5, "mensagem de erro sobre cartão"],
  ["erro", "fundo", 4.5, "mensagem de erro sobre o fundo"],
  ["erro", "erro-fundo", 4.5, "erro sobre faixa de erro"],
  ["erro-texto", "erro-fundo", 4.5, "texto da faixa de erro"],
  // Contorno de controle (não é texto): 3:1 contra o que fica dentro (branco) E contra o que fica fora (fundo).
  ["borda-controle", "superficie", 3, "contorno de campo sobre branco"],
  ["borda-controle", "fundo", 3, "contorno de campo sobre o fundo creme"],
  ["contorno-sobre-marca", "marca", 3, "botão secundário dentro do cartão de destaque"],
];

describe("tokens de cor (globals.css)", () => {
  it("declara todas as cores que os pares usam", () => {
    const faltando = [...new Set(PARES.flatMap(([a, b]) => [a, b]))].filter((r) => !r.startsWith("#") && !tokens[r]);
    expect(faltando, "cores sem declaração `--color-…` em globals.css").toEqual([]);
  });

  it.each(PARES)("%s sobre %s tem pelo menos %s:1 (%s)", (frente, fundo, minimo) => {
    const razao = contraste(cor(frente), cor(fundo));
    expect(razao, `${frente} (${cor(frente)}) sobre ${fundo} (${cor(fundo)}) = ${razao.toFixed(2)}:1`).toBeGreaterThanOrEqual(minimo);
  });

  it("a cor da logo não serve para texto: sobre branco fica abaixo de 3:1 e por isso só decora", () => {
    expect(contraste(cor("marca-logo"), BRANCO)).toBeLessThan(3);
  });
});
