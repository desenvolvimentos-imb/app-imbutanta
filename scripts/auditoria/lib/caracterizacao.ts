// Teste de caracterização das telas (feature 009; pesquisa, decisão 14): prova que uma correção "não
// mudou nada para o usuário" comparando o TEXTO visível e os LINKS de cada tela antes e depois. O que
// vale é "igual" ou "diferente"; no diferente, o relatório mostra o que entrou e o que saiu.
// Só lógica pura. O texto das telas pode conter dados de teste e por isso vive em `.auditoria-local/`
// (ignorado pelo git), nunca no repositório.

/** Trechos que mudam sozinhos ou são do próprio Next, excluídos POR NOME (nada de "ignorar o que for diferente"). */
export const RUIDO_POR_NOME: readonly RegExp[] = [
  /^Next\.js \d/i, // indicador de desenvolvimento
  /^Open Next\.js Dev Tools$/i,
  /^Skip to content$/i,
];

/** Uma linha por trecho, sem espaços sobrando, sem linha vazia e sem o ruído conhecido. */
export function limparTexto(bruto: string): string {
  return bruto
    .split("\n")
    .map((linha) => linha.replace(/\s+/g, " ").trim())
    .filter((linha) => linha !== "" && !RUIDO_POR_NOME.some((r) => r.test(linha)))
    .join("\n");
}

export type DiferencaDeTexto = {
  igual: boolean;
  adicionadas: string[];
  removidas: string[];
  /** As mesmas linhas, em outra ordem: continua sendo uma mudança visível. */
  soNaOrdem: boolean;
};

function contar(linhas: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const l of linhas) m.set(l, (m.get(l) ?? 0) + 1);
  return m;
}

/** Compara dois textos já limpos (ou duas listas de links, uma por linha). */
export function compararTexto(salvo: string, atual: string): DiferencaDeTexto {
  if (salvo === atual) return { igual: true, adicionadas: [], removidas: [], soNaOrdem: false };
  const antes = salvo === "" ? [] : salvo.split("\n");
  const depois = atual === "" ? [] : atual.split("\n");
  const contagemAntes = contar(antes);
  const contagemDepois = contar(depois);
  const adicionadas: string[] = [];
  const removidas: string[] = [];
  for (const [linha, n] of contagemDepois) for (let i = 0; i < n - (contagemAntes.get(linha) ?? 0); i++) adicionadas.push(linha);
  for (const [linha, n] of contagemAntes) for (let i = 0; i < n - (contagemDepois.get(linha) ?? 0); i++) removidas.push(linha);
  return { igual: false, adicionadas, removidas, soNaOrdem: adicionadas.length === 0 && removidas.length === 0 };
}
