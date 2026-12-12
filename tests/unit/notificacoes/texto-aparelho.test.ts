// Feature 015, T014: o texto na tela do aparelho é genérico e só depende do TIPO (RF-036, contracts/envio-aparelho.md).
import { describe, expect, it } from "vitest";
import { TIPOS } from "@/lib/notificacoes/tipos";
import { textoDoAparelho } from "@/lib/notificacoes/texto-aparelho";

describe("textoDoAparelho", () => {
  it("tem um texto curto para cada tipo e para o aviso de teste", () => {
    for (const tipo of [...TIPOS, "teste" as const]) {
      const texto = textoDoAparelho(tipo);
      expect(texto.length, tipo).toBeGreaterThan(8);
      expect(texto.length, tipo).toBeLessThanOrEqual(60);
    }
  });

  it("não tem como carregar título, nome de pessoa ou ministério: a função só aceita o tipo", () => {
    expect(textoDoAparelho.length).toBe(1);
    // Mesmo que alguém passe dados por engano, eles são ignorados.
    const comLixo = (textoDoAparelho as unknown as (t: string, d: unknown) => string)("informativo_novo", { titulo: "Retiro secreto", ministerio: "Louvor" });
    expect(comLixo).toBe("Novo informativo");
    expect(comLixo).not.toMatch(/Retiro|Louvor/);
  });

  it("textos de exemplo da spec", () => {
    expect(textoDoAparelho("escala_incluida")).toBe("Você foi escalado(a) para uma nova escala");
    expect(textoDoAparelho("informativo_novo")).toBe("Novo informativo");
  });

  it("nenhum texto cita nome de ministério nem usa tom de urgência exagerada", () => {
    for (const tipo of TIPOS) expect(textoDoAparelho(tipo), tipo).not.toMatch(/Louvor|Recepção|Teatro|URGENTE/);
  });
});
