// Guarda o padrão dos e2e locais: build de produção, não o servidor de desenvolvimento (que estoura o tempo dos testes).
// Se este teste falhar, alguém desfez o padrão: veja o README ("e2e: o padrão é o build de produção").
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (caminho: string) => readFileSync(caminho, "utf8");
const pacote = JSON.parse(ler("package.json")) as { scripts: Record<string, string> };

describe("e2e: padrão é o build de produção", () => {
  it("`npm run test:e2e` usa o script que faz o build e escolhe as áreas", () => {
    expect(pacote.scripts["test:e2e"]).toBe("node scripts/e2e-local.mjs");
    expect(pacote.scripts["test:e2e:completo"]).toBe("node scripts/e2e-local.mjs --completa");
  });

  it("o servidor de desenvolvimento só entra com E2E_DEV, de propósito", () => {
    expect(pacote.scripts["test:e2e:dev"]).toBe("E2E_DEV=1 playwright test");
    const config = ler("playwright.config.ts");
    expect(config).toContain("const producao = !process.env.E2E_DEV;");
    expect(config).toContain('command: producao ? "npm run start" : "npm run dev"');
    expect(config).toContain("reuseExistingServer: !producao");
  });

  it("o script local força o modo produção mesmo com E2E_DEV no ambiente", () => {
    expect(ler("scripts/e2e-local.mjs")).toContain('{ E2E_DEV: "" }');
  });

  it("README, estrutura e AGENTS dizem qual é o padrão", () => {
    expect(ler("README.md")).toContain("o padrão é o build de produção");
    expect(ler("docs/estrutura.md")).toContain("npm run test:e2e");
    expect(ler("AGENTS.md")).toContain("npm run test:e2e");
  });
});
