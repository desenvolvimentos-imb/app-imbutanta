// FR-019 e SC-007: nenhum pacote em `public/biblia/` sem licença/fonte/data/atribuição, e nenhum teste com texto bíblico real.
// Limite honesto: não existe como PROVAR por código que um texto não é bíblico; aqui se garante o que dá para garantir:
//  (1) todo texto de fixture traz o marcador "Texto fictício";  (2) nenhum teste ou fixture lê o corpus publicado;
//  (3) nenhum JSON de corpus existe sem manifesto e sem estar liberado no gate (T004/B-01).
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { manifestoSchema } from "@/lib/biblia/validacao";
import { VERSOES_LIBERADAS } from "../../scripts/biblia/validar-pacote";
import { capituloFicticio, ESTRUTURA_TESTE_A, ESTRUTURA_TESTE_B, ESTRUTURA_TESTE_C, MARCADOR_FICTICIO } from "../fixtures/biblia";

const raiz = path.resolve(__dirname, "../..");
const lista = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? lista(p) : [p];
  });

describe("pacotes em public/biblia (FR-016/017)", () => {
  const publico = path.join(raiz, "public/biblia");
  const arquivos = lista(publico).filter((f) => f.endsWith(".json"));
  const manifestos = arquivos.filter((f) => path.basename(f) === "manifesto.json");

  it("todo manifesto publicado traz licença, fonte, data e atribuição e é de versão liberada", () => {
    for (const f of manifestos) {
      const m = manifestoSchema.safeParse(JSON.parse(readFileSync(f, "utf8")));
      expect(m.success, f).toBe(true);
      if (m.success) expect(VERSOES_LIBERADAS, `${f}: versão sem liberação no gate`).toContain(m.data.versao);
    }
  });

  it("nenhum JSON de corpus existe fora de um diretório com manifesto", () => {
    const comManifesto = manifestos.map((m) => path.dirname(m));
    for (const f of arquivos.filter((x) => !manifestos.includes(x))) {
      expect(comManifesto.some((d) => f.startsWith(d + path.sep)), `${f} sem manifesto`).toBe(true);
    }
  });

  it("não há pacote estático público (T070: o texto da BLIVRE vive no banco, só para autenticado; NVI e NTLH aguardam permissão; Almeida está fora)", () => {
    expect(arquivos).toEqual([]);
    expect(VERSOES_LIBERADAS).toEqual([]);
  });
});

describe("testes só com texto fictício (FR-019, SC-007)", () => {
  it("toda unidade das fixtures traz o marcador de texto fictício", () => {
    for (const e of [ESTRUTURA_TESTE_A, ESTRUTURA_TESTE_B, ESTRUTURA_TESTE_C]) {
      for (const l of e.livros) {
        for (const c of l.capitulos) {
          for (const u of capituloFicticio(e, l.livro, c.capitulo)!.unidades) expect(u.texto.startsWith(MARCADOR_FICTICIO)).toBe(true);
        }
      }
    }
  });

  it("nenhum teste nem fixture lê o corpus publicado", () => {
    const proprio = path.basename(__filename);
    for (const f of lista(path.join(raiz, "tests")).filter((x) => /\.(ts|tsx|json)$/.test(x) && path.basename(x) !== proprio)) {
      expect(readFileSync(f, "utf8").includes("public/biblia"), f).toBe(false);
    }
  });

  it("versões de fixture nunca usam o identificador de uma tradução real", () => {
    for (const e of [ESTRUTURA_TESTE_A, ESTRUTURA_TESTE_B, ESTRUTURA_TESTE_C]) {
      expect(e.versao.startsWith("teste-")).toBe(true);
      expect(["blivre-2018-tr", "almeida-1911", "nvi", "ntlh"]).not.toContain(e.versao);
    }
  });
});
