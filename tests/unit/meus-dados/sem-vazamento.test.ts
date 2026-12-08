// 014 / T057 e T058: varredura do código. (1) a função meus_dados() só é chamada pelo módulo de consultas; (2) nada do que a cópia contém vai para log
// (só códigos de erro); (3) a cópia não é guardada (nenhum armazenamento, nenhuma URL compartilhável); (4) os arquivos desta funcionalidade não trazem
// telefone nem e-mail reais (só pessoas fictícias, @teste.local).
import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : /\.(ts|tsx)$/.test(nome) ? [caminho] : [];
  });
}
const lido = (f: string) => readFileSync(f, "utf8");
const origem = arquivos("src");
const daFuncionalidade = [
  ...arquivos(join("src", "lib", "meus-dados")),
  ...arquivos(join("src", "app", "(titular)")),
  ...arquivos(join("tests", "unit", "meus-dados")),
  join("tests", "integration", "meus-dados-api.test.ts"),
  join("tests", "e2e", "meus-dados.spec.ts"),
];

describe("a cópia dos dados não vaza", () => {
  it("meus_dados() só é chamada pelo módulo de consultas", () => {
    const culpados = origem.filter((f) => /rpc\(\s*["']meus_dados["']/.test(lido(f)) && f !== join("src", "lib", "meus-dados", "consultas.ts"));
    expect(culpados).toEqual([]);
  });

  it("o que vai para o log são só mensagens fixas e códigos de erro, nunca a resposta", () => {
    for (const f of arquivos(join("src", "lib", "meus-dados")).concat(arquivos(join("src", "app", "(titular)")))) {
      for (const linha of lido(f).split("\n").filter((l) => /console\.(log|info|warn|error|debug)/.test(l))) {
        expect(linha, `${f}: ${linha.trim()}`).toMatch(/error\??\.code|\.code \?\?/);
        // Depois da mensagem fixa entre aspas, o único argumento é o código do erro.
        const argumentos = linha.replace(/console\.\w+\(\s*"[^"]*"/, "");
        expect(argumentos, f).not.toMatch(/resposta|doc\b|documento|json|html|JSON\.stringify/i);
      }
    }
  });

  it("a rota de download não guarda o arquivo: sem gravação em disco, armazenamento ou URL assinada", () => {
    const rota = lido(join("src", "app", "(titular)", "meus-dados", "baixar", "route.ts"));
    expect(rota).not.toMatch(/writeFile|createWriteStream|\.storage|createSignedUrl|getPublicUrl/);
    expect(rota).toMatch(/no-store/);
    expect(rota).toMatch(/attachment/);
  });

  it("nenhum arquivo da funcionalidade traz telefone ou e-mail reais", () => {
    for (const f of daFuncionalidade) {
      const texto = lido(f);
      const emails = texto.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [];
      for (const e of emails) expect(e, `${f}: ${e}`).toMatch(/@(teste\.local|example\.(com|org)|local)$/);
      // Telefone no formato brasileiro de verdade (DDD + 9 + 8 dígitos), sem ser o telefone de exemplo da própria tela.
      const fones = (texto.match(/\(?\b\d{2}\)?\s?9\d{4}-?\d{4}\b/g) ?? []).filter((t) => !/95673-?2628/.test(t));
      expect(fones, f).toEqual([]);
    }
  });
});
