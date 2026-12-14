// Regra de manutenção da funcionalidade 021 (identidade visual): as cores saem dos tokens de `src/app/globals.css`
// (`bg-marca`, `text-tinta`, `border-borda-controle`…), nunca da paleta padrão do Tailwind (`blue-900`, `slate-500`…).
// Assim trocar a identidade é mexer em um arquivo, e uma tela nova não reintroduz o visual antigo sem o teste avisar.
// Mesmo espírito do `sem-larguras-proprias`. A página de impressão dos relatórios fica de fora de propósito: ela continua
// sóbria, em preto sobre branco, e não usa o visual de tela.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = path.resolve(__dirname, "../../src");
const EXCECOES = [path.join(RAIZ, "app", "(impressao)"), path.join(RAIZ, "components", "ImpressaoRelatorio.tsx")];
// Cores fixas de propósito (028, contracts/tema.md): a logo e o botão do Google têm marca própria; o canvas das imagens, o
// manifesto, a cor do navegador e a cópia dos dados pessoais (arquivo-leitura) não seguem o tema.
const FIXAS = [
  "components/base/LogoIgreja.tsx",
  "components/BotaoGoogle.tsx",
  "lib/avisos/imagem.ts",
  "lib/meus-dados/arquivo-leitura.ts",
  "app/layout.tsx",
  "app/manifest.ts",
].map((f) => path.join(RAIZ, ...f.split("/")));
// `text-white`, `bg-white`, `text-black`, `bg-black` (com ou sem prefixo/opacidade) e hexadecimais soltos: o tema escuro não os alcança.
const COR_FIXA = /\b(?:text|bg|border|ring|outline|fill|stroke|from|to|via|divide|decoration|shadow|caret|accent)-(?:white|black)\b|#[0-9a-fA-F]{3,8}\b/;
const PALETAS = "slate|gray|zinc|neutral|stone|blue|sky|indigo|red|rose|amber|orange|yellow|green|emerald|teal|cyan|lime|purple|violet|fuchsia|pink";
const USOS = "bg|text|border|ring|outline|fill|stroke|divide|accent|placeholder|from|to|via|decoration|shadow|caret";
// Ex.: `bg-blue-900`, `hover:text-slate-700`, `border-t-red-800`, `bg-amber-50/50`.
const ANTIGA = new RegExp(`\\b(?:${USOS})-(?:[a-z]+-)?(?:${PALETAS})-\\d{2,3}\\b`);

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = path.join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.(tsx|ts|css)$/.test(nome) ? [caminho] : [];
  });
}

describe("cores da paleta antiga", () => {
  it("nenhuma tela ou componente usa classe de cor do Tailwind fora dos tokens", () => {
    const infratores = arquivos(RAIZ)
      .filter((f) => !EXCECOES.some((e) => f.startsWith(e)))
      .flatMap((f) =>
        readFileSync(f, "utf-8")
          .split("\n")
          .map((linha, i) => ({ f, i: i + 1, achou: ANTIGA.exec(linha) }))
          .filter((x) => x.achou)
          .map((x) => `${path.relative(RAIZ, x.f)}:${x.i} (${x.achou![0]})`),
      );
    expect(infratores).toEqual([]);
  });

  it("nenhuma cor fixa (branco, preto ou hexadecimal) fora das exceções do tema escuro", () => {
    const infratores = arquivos(RAIZ)
      .filter((f) => !f.endsWith(".css") && !EXCECOES.some((e) => f.startsWith(e)) && !FIXAS.includes(f))
      .flatMap((f) =>
        readFileSync(f, "utf-8")
          .split("\n")
          .map((linha, i) => ({ f, i: i + 1, linha, achou: COR_FIXA.exec(linha) }))
          // Comentários não pintam nada: só vale o que está no código.
          .filter((x) => x.achou && !/^\s*(\/\/|\*|\/\*)/.test(x.linha))
          .map((x) => `${path.relative(RAIZ, x.f)}:${x.i} (${x.achou![0]})`),
      );
    expect(infratores, "use tokens (`text-na-marca`, `bg-superficie`, `bg-veu`…): ver specs/028-…/contracts/tema.md").toEqual([]);
  });

  it("a cópia dos dados pessoais e os e-mails não dependem do tema (RF-033)", () => {
    const leitura = readFileSync(path.join(RAIZ, "lib", "meus-dados", "arquivo-leitura.ts"), "utf-8");
    expect(leitura).not.toMatch(/data-tema|var\(--color-/);
    const modelos = path.resolve(__dirname, "../../supabase/templates");
    for (const nome of readdirSync(modelos).filter((n) => n.endsWith(".html"))) {
      expect(readFileSync(path.join(modelos, nome), "utf-8"), nome).not.toMatch(/data-tema|prefers-color-scheme/);
    }
  });
});
