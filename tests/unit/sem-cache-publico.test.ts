// T046 (guarda do plano da 008): a página pública NÃO pode ter cache de dados. Retirar um informativo precisa valer
// na próxima abertura (RF-015: no máximo 5 minutos, e o único cache permitido é o da imagem, com tempo limitado).
// Estes testes falham se alguém, por "otimização", introduzir um cache sem perceber o que está arriscando.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = path.resolve(__dirname, "../..");
const PASTA = path.join(RAIZ, "src/app/informativos-publicos");

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = path.join(pasta, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho];
  });
}

const PROIBIDOS: [RegExp, string][] = [
  [/export\s+const\s+revalidate/, "`export const revalidate` guarda a página pronta e adia a retirada de um informativo"],
  [/["']use cache["']/, "`use cache` guarda dados e adia a retirada de um informativo"],
  [/unstable_cache/, "`unstable_cache` guarda dados e adia a retirada de um informativo"],
  [/generateStaticParams/, "`generateStaticParams` gera páginas prontas no build; o informativo retirado continuaria aparecendo"],
  [/force-static/, "`force-static` gera a página uma vez; o informativo retirado continuaria aparecendo"],
];

describe("a página pública é dinâmica, sem cache de dados", () => {
  const todos = arquivos(PASTA);

  it("existem arquivos a conferir", () => {
    expect(todos.length).toBeGreaterThan(5);
  });

  for (const [regra, motivo] of PROIBIDOS) {
    it(`nenhum arquivo contém ${regra}`, () => {
      const culpados = todos.filter((f) => regra.test(readFileSync(f, "utf8")));
      expect(culpados.map((f) => path.relative(RAIZ, f)), motivo).toEqual([]);
    });
  }

  it("não existe loading.tsx em [id]: com ele o 404 viria como 200 (a tela 'não disponível' não seria um 404 de verdade)", () => {
    expect(existsSync(path.join(PASTA, "[id]/loading.tsx"))).toBe(false);
  });

  it("next.config.ts não liga cacheComponents (mudaria o modelo de cache de todas as páginas)", () => {
    const config = readFileSync(path.join(RAIZ, "next.config.ts"), "utf8");
    expect(config).not.toMatch(/cacheComponents\s*:\s*true/);
  });

  it("as páginas e as leituras públicas usam o cliente SEM sessão, nunca o que lê os cookies de login", () => {
    // Quem está logado deve ver a página como visitante (RF-009). As funções públicas devolvem o mesmo aos dois papéis,
    // então só este teste percebe se alguém trocar o cliente: o resultado na tela continuaria igual por enquanto.
    const alvos = [...todos.filter((f) => /\.(ts|tsx)$/.test(f)), path.join(RAIZ, "src/lib/informativos/publicas.ts")];
    const culpados = alvos.filter((f) => /@\/lib\/supabase\/server/.test(readFileSync(f, "utf8")));
    expect(culpados.map((f) => path.relative(RAIZ, f)), "usar criarClienteServidor aqui carrega o login da pessoa na página pública").toEqual([]);
  });
});
