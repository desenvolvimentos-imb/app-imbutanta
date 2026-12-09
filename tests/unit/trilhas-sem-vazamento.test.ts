// Feature 019 (privacidade): o código das trilhas nunca lê conclusões de OUTRA pessoa nem guarda nada sobre quem segue uma trilha.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = path.resolve(__dirname, "../..");
function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const c = path.join(dir, n);
    return statSync(c).isDirectory() ? arquivos(c) : /\.(tsx?|sql)$/.test(n) ? [c] : [];
  });
}
const CODIGO = [
  ...arquivos(path.join(RAIZ, "src/lib/trilhas")),
  ...arquivos(path.join(RAIZ, "src/app/(app)/estudos/trilhas")),
  ...readdirSync(path.join(RAIZ, "src/components")).filter((n) => /Trilha|ComecePorAqui/.test(n)).map((n) => path.join(RAIZ, "src/components", n)),
];
const MIGRACOES = readdirSync(path.join(RAIZ, "supabase/migrations")).filter((n) => /_trilhas_/.test(n)).map((n) => path.join(RAIZ, "supabase/migrations", n));

describe("trilhas: nada sobre pessoas", () => {
  it("o código não consulta a tabela de conclusões diretamente (só pelas funções e visões)", () => {
    const infratores = CODIGO.filter((f) => /from\(\s*["']conclusoes_estudo["']/.test(readFileSync(f, "utf-8")));
    expect(infratores).toEqual([]);
  });
  it("o dispensar usa só o aparelho: nenhuma ação de servidor ou cookie", () => {
    const d = readFileSync(path.join(RAIZ, "src/lib/trilhas/dispensar.ts"), "utf-8");
    expect(d).toMatch(/localStorage/);
    expect(d).not.toMatch(/fetch\(|rpc\(|cookies/);
  });
  it("consultas leves (CS-008): o código não lê blocos, imagens nem texto dos estudos", () => {
    const infratores = CODIGO.filter((f) => /blocos_estudo|imagens_estudo|\.from\(\s*["']estudos["']/.test(readFileSync(f, "utf-8")));
    expect(infratores).toEqual([]);
  });
  it("as tabelas de trilhas não têm coluna de pessoa", () => {
    const sql = MIGRACOES.map((f) => readFileSync(f, "utf-8")).join("\n");
    const tabelas = [...sql.matchAll(/create table public\.(trilhas|passos_trilha)\s*\(([\s\S]*?)\n\);/g)].map((x) => x[2]);
    expect(tabelas).toHaveLength(2);
    for (const t of tabelas) expect(t).not.toMatch(/pessoa|perfil|usuario|criado_por|auth\.users/i);
  });
});
