// Descrição do evento: texto simples com links `https` (feature 024, RF-013). A tela NUNCA usa HTML cru: este módulo só divide o texto em pedaços
// "texto" e "link"; o React escapa tudo. Só `https://` vira link (nada de `http:`, `javascript:` ou `data:`).

export type Pedaco = { tipo: "texto" | "link"; valor: string };

// Um endereço vai até o primeiro espaço, aspas ou sinal de marcação; pontuação final fica de fora do link.
const ENDERECO = /https:\/\/[^\s<>"'`]+/gi;
const PONTUACAO_FINAL = /[.,;:!?)\]}]+$/;

export function dividirDescricao(texto: string): Pedaco[] {
  const pedacos: Pedaco[] = [];
  let ultimo = 0;
  for (const achado of texto.matchAll(ENDERECO)) {
    let link = achado[0];
    const inicio = achado.index ?? 0;
    const sobra = PONTUACAO_FINAL.exec(link)?.[0] ?? "";
    link = sobra ? link.slice(0, link.length - sobra.length) : link;
    if (link.length <= "https://".length) continue;
    if (inicio > ultimo) pedacos.push({ tipo: "texto", valor: texto.slice(ultimo, inicio) });
    pedacos.push({ tipo: "link", valor: link });
    ultimo = inicio + link.length;
  }
  if (ultimo < texto.length) pedacos.push({ tipo: "texto", valor: texto.slice(ultimo) });
  return pedacos;
}

/** O campo "link" do evento aceita só `https://`. */
export function linkValido(link: string): boolean {
  if (!/^https:\/\/[^\s<>"'`]+$/i.test(link)) return false;
  try {
    return new URL(link).protocol === "https:";
  } catch {
    return false;
  }
}
