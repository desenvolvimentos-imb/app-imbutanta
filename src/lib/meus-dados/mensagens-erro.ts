// Textos de "Meus dados" em português simples (contracts/rotas.md §2). Nunca mostram termo técnico.

export const MSG_FALHA = "Não conseguimos gerar sua cópia agora. Tente de novo em instantes.";
export const MSG_FORMATO = "Escolha um formato válido.";
export const MSG_SENHA_INCORRETA = "Senha incorreta.";
export const MSG_CONFIRMADO = "Identidade confirmada. Baixe agora.";

/** Hora em São Paulo, como "15:40". */
export function horaSaoPaulo(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function mensagemLimite(limite: number, liberadoEmIso: string): string {
  return `Você já baixou ${limite} cópias na última hora. Tente de novo às ${horaSaoPaulo(liberadoEmIso)}.`;
}

/** Avisos que a rota de download devolve à tela por um parâmetro curto e fixo (nunca texto livre). */
export type Alerta = { tipo: "falha" } | { tipo: "formato" } | { tipo: "limite"; limite: number; ate: string };

export function textoDoAlerta(alerta: Alerta): string {
  switch (alerta.tipo) {
    case "falha":
      return MSG_FALHA;
    case "formato":
      return MSG_FORMATO;
    case "limite":
      return mensagemLimite(alerta.limite, alerta.ate);
  }
}

/** Lê os parâmetros `alerta`, `limite` e `ate` da tela; qualquer valor fora do conhecido vira nenhum aviso. */
export function lerAlerta(p: { alerta?: string; limite?: string; ate?: string }): Alerta | null {
  if (p.alerta === "falha") return { tipo: "falha" };
  if (p.alerta === "formato") return { tipo: "formato" };
  if (p.alerta === "limite") {
    const limite = Number(p.limite);
    const ate = p.ate && !Number.isNaN(Date.parse(p.ate)) ? p.ate : null;
    if (Number.isInteger(limite) && limite > 0 && limite < 100 && ate) return { tipo: "limite", limite, ate };
  }
  return null;
}
