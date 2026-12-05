// A biblioteca de telefones (milhões de bytes de metadados) só pode rodar no SERVIDOR (ADR 0022): nenhum componente de cliente a importa,
// direta ou por `validar`, `paises` e `exibir`. A máscara e a normalização (puras e leves) são as únicas liberadas ao navegador.
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : /\.(ts|tsx)$/.test(nome) ? [caminho] : [];
  });
}

const SO_SERVIDOR = /from\s+["'](libphonenumber-js[^"']*|@\/lib\/telefone\/(validar|paises|exibir)|@\/lib\/perfil\/consultas)["']/;

describe("biblioteca de telefone fora do navegador", () => {
  const clientes = arquivos("src").filter((f) => /^\s*["']use client["']/m.test(readFileSync(f, "utf8").split("\n").slice(0, 3).join("\n")));

  it("há componentes de cliente para verificar", () => {
    expect(clientes.length).toBeGreaterThan(5);
  });
  it("nenhum componente de cliente importa módulos só de servidor", () => {
    const culpados = clientes.filter((f) => SO_SERVIDOR.test(readFileSync(f, "utf8")));
    expect(culpados).toEqual([]);
  });
  it("a máscara e a normalização não importam a biblioteca", () => {
    for (const f of ["src/lib/telefone/mascara-br.ts", "src/lib/telefone/normalizar.ts", "src/lib/telefone/ddds-br.ts"]) {
      expect(readFileSync(f, "utf8")).not.toMatch(/libphonenumber/);
    }
  });
});
