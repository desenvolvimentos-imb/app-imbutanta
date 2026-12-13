// Arquivo de leitura: um único .html autocontido (sem script, sem recurso externo), com estilo de impressão (contracts/arquivos-da-copia.md §1).
// TODO valor que vem do banco passa por `escapar`: um nome com "<script>" nunca vira marcação.
import { formatarDataHora } from "./documento";
import type { Campo, Documento } from "./tipos";

export const ALERTA_CUIDADO = "Este arquivo contém dados pessoais. Guarde-o com cuidado e não o compartilhe.";

export function escapar(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const ESTILO = `
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #fff; margin: 0; padding: 1.5rem; line-height: 1.5; }
  main { max-width: 52rem; margin: 0 auto; }
  h1 { font-size: 1.6rem; margin: 0 0 .25rem; }
  h2 { font-size: 1.25rem; margin: 2rem 0 .25rem; border-bottom: 2px solid #0f172a; padding-bottom: .25rem; }
  h3 { font-size: 1.05rem; margin: 1.25rem 0 .5rem; }
  .aviso { border: 2px solid #0f172a; padding: .75rem 1rem; margin: 1rem 0; font-weight: 600; }
  .legenda { color: #334155; margin: .25rem 0; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: .25rem 1rem; margin: .5rem 0; }
  dt { font-weight: 600; }
  dd { margin: 0; }
  table { border-collapse: collapse; width: 100%; margin: .5rem 0; }
  th, td { border: 1px solid #94a3b8; padding: .35rem .5rem; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; }
  tr { break-inside: avoid; }
  @media print { body { padding: 0; } h2 { break-after: avoid; } }
`;

function tabela(titulos: string[], linhas: Campo[][]): string {
  const cab = titulos.map((t) => `<th scope="col">${escapar(t)}</th>`).join("");
  const corpo = linhas.map((l) => `<tr>${l.map((x) => `<td>${escapar(x.valor)}</td>`).join("")}</tr>`).join("");
  return `<table><thead><tr>${cab}</tr></thead><tbody>${corpo}</tbody></table>`;
}

export function gerarArquivoLeitura(doc: Documento, geradoEmIso: string): string {
  const secoes = doc.secoes
    .map((s) => {
      const blocos = s.blocos
        .map((b) => {
          const titulo = s.blocos.length > 1 || b.tipo === "lista" ? `<h3>${escapar(b.titulo)}</h3>` : "";
          if (b.itens.length === 0) return `${titulo}<p>${escapar(s.vazia ? "Não há nada registrado nesta seção." : b.vazio)}</p>`;
          if (b.tipo === "registro") {
            const dl = b.itens[0].map((x) => `<dt>${escapar(x.rotulo)}</dt><dd>${escapar(x.valor)}</dd>`).join("");
            return `${titulo}<dl>${dl}</dl>`;
          }
          return `${titulo}${tabela(b.itens[0].map((x) => x.rotulo), b.itens)}`;
        })
        .join("");
      return `<section aria-labelledby="s-${s.id}"><h2 id="s-${s.id}">${escapar(s.titulo)}</h2>
<p class="legenda"><strong>Para que serve:</strong> ${escapar(s.paraQueServe)}</p>
${blocos}
<p class="legenda"><strong>Como corrigir ou apagar:</strong> ${escapar(s.comoCorrigirOuApagar)}</p></section>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Meus dados - IM Butantã</title>
<style>${ESTILO}</style>
</head>
<body>
<main>
<h1>Cópia dos seus dados pessoais</h1>
<p class="legenda">IM Butantã. Gerada em ${escapar(formatarDataHora(geradoEmIso))}.</p>
<p class="aviso" role="note">${escapar(ALERTA_CUIDADO)}</p>
${secoes}
</main>
</body>
</html>
`;
}
