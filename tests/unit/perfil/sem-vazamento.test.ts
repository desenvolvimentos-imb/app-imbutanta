// 013 / T064 (sabotagem S10): varredura do código-fonte para o telefone e o sexo não vazarem. Falha se alguém ligar
// `dados_pessoais` a um arquivo de exportação, a uma lista geral ou chamar as funções de contatos fora dos lugares previstos.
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
const todos = arquivos("src");

describe("telefone e sexo não vazam", () => {
  it("nenhum arquivo lê a tabela dados_pessoais direto (ela é fechada: só funções do banco)", () => {
    expect(todos.filter((f) => /from\(\s*["']dados_pessoais["']\s*\)/.test(lido(f)))).toEqual([]);
  });

  it("as funções de contatos só são chamadas por src/lib/perfil/consultas.ts", () => {
    const culpados = todos.filter((f) => /listar_contatos_(ministerio|aprovados)/.test(lido(f)) && f !== join("src", "lib", "perfil", "consultas.ts"));
    expect(culpados).toEqual([]);
  });

  it("quem importa listarContatos* é só a lista de participantes do ministério e a tela de Usuários", () => {
    const permitidos = [
      join("src", "app", "(app)", "ministerios", "[id]", "equipe", "page.tsx"),
      join("src", "app", "(app)", "usuarios", "page.tsx"),
      join("src", "lib", "perfil", "consultas.ts"),
    ];
    const culpados = todos.filter((f) => /listarContatos(Ministerio|Aprovados)/.test(lido(f)) && !permitidos.includes(f));
    expect(culpados).toEqual([]);
  });

  it("os arquivos que viram texto para outras ferramentas e os relatórios nunca citam telefone ou WhatsApp", () => {
    for (const f of ["prompt-ia.ts", "arquivo-regras.ts", "relatorio.ts", "conferencia.ts", "formato.ts"]) {
      expect(lido(join("src", "lib", "louvor", f)), f).not.toMatch(/telefone|whatsapp|telefone_e164/i);
    }
  });

  it("o arquivo para IA e o das regras não trazem sexo junto de pessoas", () => {
    for (const f of ["prompt-ia.ts", "arquivo-regras.ts"]) {
      expect(lido(join("src", "lib", "louvor", f)).replace(/Não inclua nomes[^\n]*/g, ""), f).not.toMatch(/\.sexo|sexo:/);
    }
  });

  it("escalas, listas gerais e relatórios nunca importam o módulo de perfil", () => {
    const pastas = [join("src", "lib", "escalas"), join("src", "lib", "avisos"), join("src", "lib", "estudos"), join("src", "lib", "quiz")];
    const culpados = pastas.flatMap((p) => (statSync(p, { throwIfNoEntry: false }) ? arquivos(p) : [])).filter((f) => /@\/lib\/perfil\/consultas/.test(lido(f)));
    expect(culpados).toEqual([]);
  });
});
