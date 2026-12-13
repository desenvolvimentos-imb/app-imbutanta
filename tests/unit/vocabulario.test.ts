// 026: vocabulário único. "Aviso" é o conteúdo da igreja, "notificação" é o que chega ao sino e ao aparelho e "alerta" é a advertência de tela.
// Os nomes antigos não podem voltar ao código vivo (histórico — migrações antigas, specs, decisões — fica de fora).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RAIZ = process.cwd();

function arquivos(): string[] {
  const saida = execFileSync("git", ["ls-files", "src", "tests", "scripts", "supabase/tests", "supabase/seed.sql", "public", ".env.example"], { cwd: RAIZ, encoding: "utf8" });
  return saida.split("\n").filter(Boolean).filter((a) => !/^tests\/unit\/(louvor\/referencia-005\/|vocabulario\.test\.ts)/.test(a) && !a.startsWith("public/icons"));
}

describe("vocabulário único (026)", () => {
  it("nenhum arquivo ou pasta usa 'informativo' no nome", () => {
    expect(arquivos().filter((a) => /informativ/i.test(a))).toEqual([]);
  });

  it("nenhuma tela, rota ou componente chama a lista do sino de 'avisos'", () => {
    const ruins = arquivos().filter((a) => /^src\/(app\/\(app\)\/(conta\/)?notificacoes|lib\/notificacoes|components\/[A-Za-z]*Notifica)/.test(a) && /Aviso/i.test(a.split("/").pop() ?? ""));
    expect(ruins).toEqual([]);
  });

  it("o código vivo não usa as rotas e as tabelas antigas", () => {
    const antigos = [/[\"'`(]\/informativos/, /(?<![-\w])informativos-publicos/, /\/conta\/avisos/, /\/api\/avisos/, /public\.informativos/, /\b(entregas|aparelhos|preferencias|configuracoes)_aviso\b/, /\b(categoria|tipo|canal)_aviso\b/];
    const achados: string[] = [];
    for (const a of arquivos()) {
      if (!/\.(ts|tsx|sql|inc|mjs|js|json|yml|example)$/.test(a)) continue;
      const texto = readFileSync(`${RAIZ}/${a}`, "utf8");
      for (const r of antigos) if (r.test(texto)) achados.push(`${a}: ${r}`);
    }
    expect(achados).toEqual([]);
  }, 30000);
});
