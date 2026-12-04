// Texto dos informativos: limpeza ao salvar, interpretação em árvore e trecho da lista.
// Contrato: specs/007-informativos-igreja-ministerios/contracts/formato-texto.md.
//
// O texto é um SUBCONJUNTO de Markdown guardado como o autor escreveu (já limpo) e desenhado como
// elementos React a partir da árvore devolvida aqui. Nunca vira HTML: nada deste arquivo produz
// marcas, então não há o que escapar e nada executável chega à tela (RF-009, CS-004).
//
// Os ESTUDOS (specs/010-estudos-texto-video-fotos/contracts/formato-texto.md) usam o mesmo formato mais duas
// formatações, título (`## `) e itálico (`*x*`), ligadas por opção. Desligadas por padrão: informativos e
// página pública continuam exatamente como estavam (há um teste de caracterização que prova isso).

/** Formatações extras, desligadas por padrão. Só os estudos as ligam. */
export type OpcoesTexto = { titulos?: boolean; italico?: boolean };

export type Inline =
  | { tipo: "texto"; texto: string }
  | { tipo: "negrito"; filhos: Inline[] }
  | { tipo: "italico"; filhos: Inline[] }
  | { tipo: "link"; href: string; filhos: Inline[] }
  | { tipo: "quebra" };

export type Bloco =
  | { tipo: "titulo"; filhos: Inline[] }
  | { tipo: "paragrafo"; filhos: Inline[] }
  | { tipo: "lista"; ordenada: boolean; itens: Inline[][] };

// Caracteres de controle (menos quebra de linha e tabulação, tratadas à parte) e de direção ou
// largura zero de texto: invisíveis, só servem para esconder coisas (RF-009).
const INVISIVEIS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;

const ESQUEMAS_PERIGOSOS = "(?:javascript|data|vbscript|file)";

/**
 * O texto tem algo para LER além das marcas de formatação? "**  **", "-", uma lista sem itens ou um link sem
 * texto (`[](https://...)`) valem como vazio (RF-008). Espelha `texto_informativo_valido` no banco.
 */
export function temTextoVisivel(texto: string, opcoes: OpcoesTexto = {}): boolean {
  let semMarcas = texto
    .replace(/\]\([^)]*\)/g, "") // o endereço de um link não é texto de quem lê
    .replace(/(^|\n)[ ]*(?:-|\d+\.)(?=[ \n]|$)/g, "$1"); // marcador de lista sem item
  // Título vazio ("## " sem texto): só nos estudos. Espelha `texto_estudo_valido` no banco.
  if (opcoes.titulos) semMarcas = semMarcas.replace(/(^|\n)##[ ]*(?=\n|$)/g, "$1");
  return semMarcas.replace(/[*[\]\s]/g, "").length > 0;
}

/**
 * Limpa o texto antes de gravar. É a primeira barreira; a restrição do banco (`texto_invalido`) é a
 * rede de proteção e o desenho como elementos React é a terceira. Idempotente.
 */
export function limparTexto(entrada: string): string {
  let t = entrada.replace(/\r\n?/g, "\n").replace(INVISIVEIS, "").replace(/\t/g, " ");

  // Repete até estabilizar: remover uma marca pode juntar pedaços e formar outra (`<<b>b>`).
  for (let volta = 0; volta < 20; volta++) {
    const antes = t;
    t = t
      // <script> e <style> somem COM o conteúdo (mesmo sem fechar).
      .replace(/<script\b[\s\S]*?(?:<\/script\s*>|$)/gi, "")
      .replace(/<style\b[\s\S]*?(?:<\/style\s*>|$)/gi, "")
      // Comentários, declarações (<!DOCTYPE>) e instruções (<?...>).
      .replace(/<!--[\s\S]*?(?:-->|$)/g, "")
      .replace(/<[!?][^>]*>?/g, "")
      // Qualquer outra marca de HTML: some a marca e fica o texto em volta.
      .replace(/<\/?[A-Za-z][^>\n]*>/g, "")
      // Marca que nunca fecha: tira só o "<", para o banco nunca ver "<letra".
      .replace(/<(?=[A-Za-z/!?])/g, "")
      // Link com esquema executável vira só o texto; sobra solta, ganha um espaço para não ser link.
      .replace(
        new RegExp(String.raw`\[([^\[\]]*)\]\(\s*${ESQUEMAS_PERIGOSOS}\s*:(?:[^()\n]|\([^()\n]*\))*\)`, "gi"),
        "$1",
      )
      .replace(new RegExp(String.raw`\]\(\s*(?=${ESQUEMAS_PERIGOSOS}\s*:)`, "gi"), "] (");
    if (t === antes) break;
  }

  return t
    .split("\n")
    .map((linha) => linha.replace(/ +$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Só `http`, `https` e `mailto` viram link; qualquer outro endereço é só texto. */
function hrefSeguro(href: string): string | null {
  const h = href.trim();
  if (!/^(?:https?:\/\/|mailto:)/i.test(h)) return null;
  try {
    const { protocol } = new URL(h);
    return protocol === "http:" || protocol === "https:" || protocol === "mailto:" ? h : null;
  } catch {
    return null;
  }
}

// negrito | itálico | [texto](endereço) | endereço solto. O itálico é `*texto*` com letra colada nos dois
// asteriscos, na mesma linha (`2 * 3` e `a*b` ficam como texto); dentro dele cabe negrito. As duas
// alternativas de itálico têm o MESMO número de grupos, então a numeração não muda com a opção; a inativa
// (`(?!)`) nunca casa e deixa o comportamento antigo intacto.
const ITALICO_ATIVO = String.raw`\*(?!\s)((?:[^*\n]|\*\*[^*\n]+\*\*)+?)(?<!\s)\*`;
const ITALICO_INATIVO = "(?!)()";
const RESTO_DO_PADRAO =
  String.raw`\[([^[\]]*)\]\(((?:[^()\s]|\([^()\s]*\))*)\)|(https?:\/\/[^\s<>]+)`;
const padraoInline = (italico: boolean) =>
  String.raw`\*\*(.+?)\*\*|${italico ? ITALICO_ATIVO : ITALICO_INATIVO}|${RESTO_DO_PADRAO}`;

function juntarTexto(nos: Inline[]): Inline[] {
  const saida: Inline[] = [];
  for (const no of nos) {
    const ultimo = saida[saida.length - 1];
    if (no.tipo === "texto" && ultimo?.tipo === "texto") ultimo.texto += no.texto;
    else if (!(no.tipo === "texto" && no.texto === "")) saida.push(no);
  }
  return saida;
}

function interpretarInline(
  texto: string,
  opcoes: OpcoesTexto,
  permitirNegrito = true,
  permitirItalico = true,
  permitirLink = true,
): Inline[] {
  const nos: Inline[] = [];
  let posicao = 0;
  const padrao = new RegExp(padraoInline(Boolean(opcoes.italico)), "g");
  let achado: RegExpExecArray | null;

  while ((achado = padrao.exec(texto)) !== null) {
    const [inteiro, negrito, italico, textoLink, destino, solto] = achado;
    let no: Inline[] | null = null;
    let consumido = inteiro;

    if (negrito !== undefined && permitirNegrito) {
      no = [{ tipo: "negrito", filhos: interpretarInline(negrito, opcoes, false, permitirItalico, permitirLink) }];
    } else if (italico !== undefined && permitirItalico) {
      no = [{ tipo: "italico", filhos: interpretarInline(italico, opcoes, permitirNegrito, false, permitirLink) }];
    } else if (textoLink !== undefined && permitirLink) {
      const href = hrefSeguro(destino);
      const filhos = interpretarInline(textoLink, opcoes, permitirNegrito, permitirItalico, false);
      // Endereço não permitido: sobra só o texto do link, sem link (contrato, "Endereços permitidos").
      no = href ? [{ tipo: "link", href, filhos: filhos.length ? filhos : [{ tipo: "texto", texto: href }] }] : filhos;
    } else if (solto !== undefined && permitirLink) {
      // Pontuação colada no fim do endereço faz parte da frase, não do endereço.
      const href = solto.replace(/[.,;:!?)\]]+$/, "");
      consumido = href;
      const seguro = hrefSeguro(href);
      no = seguro ? [{ tipo: "link", href: seguro, filhos: [{ tipo: "texto", texto: href }] }] : null;
    }

    if (no === null) {
      // Não é nada que se aplique aqui: avança um caractere e segue (vira texto puro).
      padrao.lastIndex = achado.index + 1;
      continue;
    }
    if (achado.index > posicao) nos.push({ tipo: "texto", texto: texto.slice(posicao, achado.index) });
    nos.push(...no);
    posicao = achado.index + consumido.length;
    padrao.lastIndex = posicao;
  }
  if (posicao < texto.length) nos.push({ tipo: "texto", texto: texto.slice(posicao) });
  return juntarTexto(nos);
}

const ITEM_DE_LISTA = /^\s*(-|\d+\.)\s+(\S.*)$/;
// Título dos estudos: exatamente `## ` (dois `#` e um espaço) no começo da linha. `#`, `###` e `##x` não são título.
const TITULO = /^##[ ](.*)$/;

/**
 * Transforma o texto (já limpo) em árvore: parágrafos, listas (marcadores e numeradas, sem listas
 * aninhadas), negrito e links seguros; com as opções, também títulos (`## `) e itálico (`*x*`).
 * Texto estranho vira texto puro, nunca erro.
 */
export function interpretarTexto(texto: string, opcoes: OpcoesTexto = {}): Bloco[] {
  const blocos: Bloco[] = [];
  for (const pedaco of texto.replace(/\r\n?/g, "\n").split(/\n[ \t]*\n/)) {
    let paragrafo: string[] = [];
    let lista: { ordenada: boolean; itens: Inline[][] } | null = null;

    const fecharParagrafo = () => {
      if (!paragrafo.length) return;
      const filhos: Inline[] = [];
      paragrafo.forEach((linha, i) => {
        if (i > 0) filhos.push({ tipo: "quebra" });
        filhos.push(...interpretarInline(linha.trim(), opcoes));
      });
      blocos.push({ tipo: "paragrafo", filhos: juntarTexto(filhos) });
      paragrafo = [];
    };
    const fecharLista = () => {
      if (lista) blocos.push({ tipo: "lista", ordenada: lista.ordenada, itens: lista.itens });
      lista = null;
    };

    for (const linha of pedaco.split("\n")) {
      if (linha.trim() === "") continue;
      if (opcoes.titulos) {
        const titulo = TITULO.exec(linha);
        // "##" sem texto vale como linha vazia (não conta como texto legível): separa e some.
        if (titulo || linha.trim() === "##") {
          fecharParagrafo();
          fecharLista();
          const conteudo = titulo?.[1].trim() ?? "";
          if (conteudo !== "") blocos.push({ tipo: "titulo", filhos: interpretarInline(conteudo, opcoes) });
          continue;
        }
      }
      const item = ITEM_DE_LISTA.exec(linha);
      if (item) {
        const ordenada = item[1] !== "-";
        fecharParagrafo();
        if (lista && lista.ordenada !== ordenada) fecharLista();
        lista ??= { ordenada, itens: [] };
        lista.itens.push(interpretarInline(item[2].trim(), opcoes));
      } else {
        fecharLista();
        paragrafo.push(linha);
      }
    }
    fecharParagrafo();
    fecharLista();
  }
  return blocos;
}

/**
 * Trecho da lista (~160 caracteres): sem marcas, em uma linha só, cortado em fim de palavra e com
 * reticências quando cortado. O corte e a limpeza são do app (o banco só entrega os 400 primeiros).
 */
export function gerarTrecho(texto: string, maximo = 160): string {
  const simples = texto
    .replace(/\[([^[\]]*)\]\((?:[^()\s]|\([^()\s]*\))*\)/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/^\s*(?:-|\d+\.)\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  if (simples.length <= maximo) return simples;
  let corte = simples.slice(0, maximo);
  if (simples[maximo] !== " ") {
    const ultimoEspaco = corte.lastIndexOf(" ");
    if (ultimoEspaco > 0) corte = corte.slice(0, ultimoEspaco);
  }
  return `${corte.trimEnd()}…`;
}
