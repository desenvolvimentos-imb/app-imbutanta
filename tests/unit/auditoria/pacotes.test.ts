// Peso do JavaScript do navegador por rota, a partir dos registros do `next analyze export`
// (feature 009; contrato de medições, itens 5 e 9). Sem rodar o Next: só registros de exemplo.
import { describe, expect, it } from "vitest";
import { pesoPorPacote, pesoPorRota, type Registro } from "../../../scripts/auditoria/lib/pacotes";

const part = (route: string, filename: string, source_path: string, size: number, compressed_size: number): Registro => ({
  type: "part",
  route,
  filename,
  source_path,
  size,
  compressed_size,
});
const grupo = (route: string, kind: string, outputs: string[]): Registro => ({ type: "group", route, kind, outputs });

const REGISTROS: Registro[] = [
  grupo("/entrar", "bootstrap", ["[client-fs]/_next/static/chunks/base.js", "[client-fs]/_next/static/chunks/base.css"]),
  grupo("/entrar", "render_dependent", ["[client-fs]/_next/static/chunks/form.js"]),
  grupo("/editar", "bootstrap", ["[client-fs]/_next/static/chunks/base.js"]),
  grupo("/editar", "render_dependent", ["[client-fs]/_next/static/chunks/form.js", "[client-fs]/_next/static/chunks/zod.js"]),
  part("/entrar", "[client-fs]/_next/static/chunks/base.js", "[project]/node_modules/next/dist/client/a.js", 1000, 300),
  part("/entrar", "[client-fs]/_next/static/chunks/base.js", "[project]/node_modules/next/dist/client/b.js", 500, 100),
  part("/entrar", "[client-fs]/_next/static/chunks/form.js", "[project]/src/components/Form.tsx", 200, 80),
  part("/editar", "[client-fs]/_next/static/chunks/base.js", "[project]/node_modules/next/dist/client/a.js", 1000, 300),
  part("/editar", "[client-fs]/_next/static/chunks/zod.js", "[project]/node_modules/zod/v4/index.js", 900, 250),
  // Arquivo de servidor e CSS não contam como JavaScript do navegador.
  part("/entrar", "[output]/.next/server/chunks/ssr/x.js", "[project]/src/app/page.tsx", 9999, 9999),
  part("/entrar", "[client-fs]/_next/static/chunks/base.css", "[project]/src/app/globals.css", 777, 77),
];

describe("pesoPorRota", () => {
  const pesos = new Map(pesoPorRota(REGISTROS).map((p) => [p.rota, p]));

  it("separa o compartilhado (bootstrap) do total da rota", () => {
    expect(pesos.get("/entrar")).toMatchObject({ compartilhadoGz: 400, totalGz: 480, totalBruto: 1700, arquivos: 2 });
  });

  it("soma só JavaScript do navegador: ignora CSS e arquivos do servidor", () => {
    expect(pesos.get("/entrar")!.totalGz).toBe(480);
  });

  it("uma rota com pacote próprio pesa mais que o compartilhado", () => {
    expect(pesos.get("/editar")).toMatchObject({ compartilhadoGz: 300, totalGz: 550 });
  });

  it("pacote que a rota carrega e que não tem registro de tamanho não quebra a soma", () => {
    // `/editar` carrega form.js, que só tem tamanho registrado na outra rota.
    expect(pesos.get("/editar")!.arquivos).toBe(3);
  });
});

describe("pesoPorPacote", () => {
  it("agrupa por pacote npm e, fora de node_modules, pelas duas primeiras pastas do projeto", () => {
    const pacotes = pesoPorPacote(REGISTROS, "/entrar");
    expect(pacotes).toEqual([
      { pacote: "next", gz: 400, bruto: 1500 },
      { pacote: "src/components", gz: 80, bruto: 200 },
    ]);
  });

  it("uma rota sem registros devolve lista vazia", () => {
    expect(pesoPorPacote(REGISTROS, "/nada")).toEqual([]);
  });
});
