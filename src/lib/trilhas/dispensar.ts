// "Dispensar" o cartão "Comece por aqui" (feature 019, RF-024): fica SÓ no aparelho, em `localStorage`. Nada disto vai ao servidor nem é dado pessoal
// guardado por nós. A assinatura é `id:versao` da trilha: quando a trilha muda (a versão sobe) ou outra passa a ser a marcada, a assinatura muda e o
// cartão volta. Limpar os dados do navegador também o traz de volta (aceito na especificação).

export const CHAVE_DISPENSADA = "trilha-dispensada";

export function assinaturaDaTrilha(id: string, versao: number): string {
  return `${id}:${versao}`;
}

type Armazenamento = Pick<Storage, "getItem" | "setItem">;

function armazenamento(): Armazenamento | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null; // navegação privada ou armazenamento bloqueado: o cartão simplesmente não é lembrado
  }
}

export function foiDispensada(assinatura: string, onde: Armazenamento | null = armazenamento()): boolean {
  try {
    return onde?.getItem(CHAVE_DISPENSADA) === assinatura;
  } catch {
    return false;
  }
}

export function dispensar(assinatura: string, onde: Armazenamento | null = armazenamento()): void {
  try {
    onde?.setItem(CHAVE_DISPENSADA, assinatura);
  } catch {
    // sem espaço ou bloqueado: sem efeito
  }
}
