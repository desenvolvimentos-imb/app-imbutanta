import { describe, expect, it } from "vitest";
import { COMBINACOES_ACEITAS, NAVEGADORES_POR_SISTEMA, NOME_ICONE, deteccaoDaEscolha, guiaPara } from "@/lib/instalacao/guias";

const base = { aparelho: "celular" as const, versaoIos: null, seguro: true };

describe("guias", () => {
  it("todo par aceito tem guia próprio, com título, passos e ícones com nome", () => {
    expect(COMBINACOES_ACEITAS).toHaveLength(9);
    for (const { sistema, navegador } of COMBINACOES_ACEITAS) {
      const g = guiaPara({ ...base, sistema, navegador });
      expect(g.id).toBe(`${sistema}-${navegador}`);
      expect(g.geral).toBe(false);
      expect(g.titulo).toMatch(/^Instalar no (iPhone|Android), pelo /);
      expect(g.passos.length).toBeGreaterThanOrEqual(3);
      for (const p of g.passos) {
        expect(p.texto.length).toBeGreaterThan(5);
        if (p.icone) expect(NOME_ICONE[p.icone]).toBeTruthy();
      }
    }
  });
  it("os títulos do texto da funcionalidade", () => {
    expect(guiaPara({ ...base, sistema: "ios", navegador: "safari" }).titulo).toBe("Instalar no iPhone, pelo Safari");
    expect(guiaPara({ ...base, sistema: "android", navegador: "chrome" }).titulo).toBe("Instalar no Android, pelo Chrome");
    expect(guiaPara({ ...base, aparelho: "tablet", sistema: "ios", navegador: "safari" }).titulo).toBe("Instalar no iPad, pelo Safari");
  });
  it("o seletor cobre exatamente os pares aceitos", () => {
    const pares = (Object.keys(NAVEGADORES_POR_SISTEMA) as Array<"android" | "ios">).flatMap((s) => NAVEGADORES_POR_SISTEMA[s].map((n) => `${s}-${n}`));
    expect(pares.sort()).toEqual(COMBINACOES_ACEITAS.map((c) => `${c.sistema}-${c.navegador}`).sort());
    expect(guiaPara(deteccaoDaEscolha("android", "samsung", false)).id).toBe("android-samsung");
  });
  it("não reconhecido: guia geral com seletor", () => {
    const g = guiaPara({ ...base, sistema: "android", navegador: "outro", seguro: false });
    expect(g).toMatchObject({ geral: true, comSeletor: true, alerta: "nao_reconhecido" });
  });
  it("navegador embutido: primeiro abrir no navegador, depois os passos do Safari (iOS) ou do Chrome (Android)", () => {
    const ios = guiaPara({ ...base, sistema: "ios", navegador: "embutido" });
    expect(ios).toMatchObject({ alerta: "embutido", id: "ios-safari" });
    expect(ios.passosAntes.some((p) => p.botao === "Abrir no navegador")).toBe(true);
    expect(guiaPara({ ...base, sistema: "android", navegador: "embutido" }).id).toBe("android-chrome");
  });
  it("iOS antigo demais para Chrome, Firefox e Edge: usar o Safari", () => {
    for (const navegador of ["chrome", "firefox", "edge"] as const) {
      expect(guiaPara({ ...base, sistema: "ios", navegador, versaoIos: 15.7 })).toMatchObject({ alerta: "ios_antigo", id: "ios-safari" });
      expect(guiaPara({ ...base, sistema: "ios", navegador, versaoIos: 16.4 }).alerta).toBeNull();
    }
    expect(guiaPara({ ...base, sistema: "ios", navegador: "safari", versaoIos: 15.0 }).alerta).toBeNull();
  });
  it("'Instalar agora' só onde o navegador pode oferecer", () => {
    expect(guiaPara({ ...base, sistema: "android", navegador: "chrome" }).podeInstalarComUmToque).toBe(true);
    expect(guiaPara({ ...base, sistema: "android", navegador: "firefox" }).podeInstalarComUmToque).toBe(false);
    expect(guiaPara({ ...base, sistema: "ios", navegador: "safari" }).podeInstalarComUmToque).toBe(false);
    expect(guiaPara({ ...base, sistema: "android", navegador: "embutido" }).podeInstalarComUmToque).toBe(false);
  });
  it("'Não apareceu?': só as causas que se aplicam ao aparelho", () => {
    const ids = (g: ReturnType<typeof guiaPara>) => g.causas.map((c) => c.id);
    expect(ids(guiaPara({ ...base, sistema: "android", navegador: "chrome" }))).toEqual(["navegador_errado", "versao_antiga", "espaco", "janela_recusada"]);
    expect(ids(guiaPara({ ...base, sistema: "ios", navegador: "safari" }))).toEqual(["navegador_errado", "versao_antiga", "espaco"]);
    expect(ids(guiaPara({ ...base, sistema: "android", navegador: "firefox" }))).not.toContain("janela_recusada");
  });
});
