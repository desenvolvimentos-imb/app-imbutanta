// Textos fixos do teste de caracterização do interpretador (T009 da 010). Inclui de propósito o que os estudos
// passaram a tratar de outro jeito (`## x`, `*x*`, `***x***`), para provar que, com as opções DESLIGADAS (o padrão
// dos informativos), a saída continua exatamente a de antes.
export const TEXTOS_CARACTERIZACAO: string[] = [
  "Texto simples de um parágrafo.",
  "Primeira linha\nsegunda linha\n\nOutro parágrafo.",
  "## Um título",
  "##sem espaço\n### três\n# um só",
  "## ",
  "*itálico*",
  "um *itálico* no meio e **negrito** também",
  "**negrito**",
  "***negrito e itálico***",
  "2 * 3 * 4 e a*b",
  "- item um\n- item dois\n\n1. primeiro\n2. segundo",
  "Texto\n- lista logo depois\n- do parágrafo",
  "Veja [a página](https://exemplo.org/a) e https://exemplo.org/b, ou escreva para [nós](mailto:oi@exemplo.org).",
  "[x](javascript:alert(1)) e [y](data:text/html,<b>1</b>) e [z](/relativo)",
  "<script>alert(1)</script>Olá <b>mundo</b> <img src=x onerror=alert(1)>",
  "[link com **negrito**](https://exemplo.org) e **negrito com [link](https://exemplo.org)**",
  "Linha com\ttabulação e ​invisível‮ e controle\u0007.",
  "   \n\n  ",
  "**  **\n-\n[](https://exemplo.org)",
  "a < b e 1 <3 e x > y",
];
