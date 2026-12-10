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
});
