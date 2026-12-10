// Lógica pura dos sinais de carregamento (funcionalidade 023): que clique conta como navegação e como a barra muda de fase.
// Sem React e sem DOM de verdade (recebe só o que precisa), para testar em Node. O componente `SinalDeNavegacao` liga isto ao navegador.

/** A barra só aparece se a navegação passar deste tempo (RF-015). */
export const ATRASO_DA_BARRA_MS = 150;
/** Teto de segurança: um clique que nunca vira navegação (ex.: redirecionamento de volta à mesma tela) não deixa a barra para sempre. */
export const TETO_DOS_SINAIS_MS = 60_000;

export const TEXTO_CARREGANDO = "Carregando a próxima tela";
export const TEXTO_CARREGADO = "Tela carregada";

export type Fase = "parada" | "espera" | "avancando" | "completando";
export type Passo = "iniciar" | "passou-o-atraso" | "chegou" | "terminou-de-completar" | "abandonar";

/** Transições: clique válido → espera (0–150 ms, nada visível) → avançando → completando → parada. */
export function proximaFase(fase: Fase, passo: Passo): Fase {
  switch (passo) {
    case "iniciar":
      return "espera"; // um novo clique reinicia, sem passar por "parada"
    case "passou-o-atraso":
      return fase === "espera" ? "avancando" : fase;
    case "chegou":
      // Navegação rápida (ainda na espera) não mostrou nada: volta direto a "parada".
      return fase === "avancando" ? "completando" : fase === "espera" ? "parada" : fase;
    case "terminou-de-completar":
      return fase === "completando" ? "parada" : fase;
    case "abandonar":
      return fase === "avancando" ? "completando" : "parada";
  }
}

/**
 * O que o ouvinte precisa saber de um clique (um recorte do MouseEvent e do <a>). Não olha `defaultPrevented`: o `<Link>` do Next
 * cancela o comportamento padrão justamente para navegar pelo roteador, então ele é verdadeiro nas navegações que interessam.
 */
export type CliqueNoLink = {
  botao: number;
  teclaModificadora: boolean;
  href: string | null;
  alvo: string | null;
  baixar: boolean;
  atual: boolean;
};

/**
 * Diz se um clique é uma navegação interna que vale mostrar como "carregando": clique primário, sem tecla modificadora, link do
 * mesmo site, sem `target` fora da janela, sem `download`, destino diferente da tela atual (caminho + busca) e que não é o item
 * já ativo (`aria-current="page"`). Âncora `#` na mesma página e links externos não contam.
 */
export function ehNavegacaoInterna(c: CliqueNoLink, origem: string, enderecoAtual: string): boolean {
  if (c.botao !== 0 || c.teclaModificadora || c.baixar || c.atual) return false;
  if (!c.href) return false;
  if (c.alvo && c.alvo !== "_self") return false;
  let destino: URL;
  let agora: URL;
  try {
    agora = new URL(enderecoAtual, origem);
    destino = new URL(c.href, agora); // relativo à tela atual: "#ancora" e "?filtro=1" continuam na mesma tela
  } catch {
    return false;
  }
  if (destino.origin !== new URL(origem).origin) return false;
  if (destino.pathname === agora.pathname && destino.search === agora.search) return false; // mesma tela (inclui âncora #)
  return true;
}
