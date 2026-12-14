import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { DADOS_DO_TIPO, EMOJIS, REACOES, TIPOS_DE_EVENTO } from "@/lib/agenda/tipos";

describe("tipos da agenda", () => {
  it("todo tipo tem ícone desenhado e texto, e cada tipo tem um ícone diferente (nunca só cor, nunca só o ícone)", () => {
    // Os nomes de ícone existentes vêm do desenho de `Icone.tsx` (chaves do objeto `DESENHOS`).
    const fonte = readFileSync(path.resolve(__dirname, "../../src/components/base/Icone.tsx"), "utf-8");
    const existentes = new Set([...fonte.slice(fonte.indexOf("const DESENHOS")).matchAll(/^ {2}([a-z]+):/gm)].map((m) => m[1]));
    for (const t of TIPOS_DE_EVENTO) {
      expect(DADOS_DO_TIPO[t].rotulo.length).toBeGreaterThan(0);
      expect(existentes.has(DADOS_DO_TIPO[t].icone), `ícone de ${t}`).toBe(true);
    }
    expect(new Set(TIPOS_DE_EVENTO.map((t) => DADOS_DO_TIPO[t].icone)).size).toBe(TIPOS_DE_EVENTO.length);
    expect(TIPOS_DE_EVENTO.map((t) => DADOS_DO_TIPO[t].icone)).toEqual(["cruz", "pessoas", "livro", "estrela", "calendario"]);
  });
  it("são cinco reações, cada uma com emoji e nome em texto", () => {
    expect(EMOJIS).toHaveLength(5);
    for (const e of EMOJIS) {
      expect(REACOES[e].emoji).toBeTruthy();
      expect(REACOES[e].nome).toBeTruthy();
      expect(REACOES[e].leitor).toBeTruthy();
    }
    expect(new Set(EMOJIS.map((e) => REACOES[e].nome)).size).toBe(5);
  });
});
