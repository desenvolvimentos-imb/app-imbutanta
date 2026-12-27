// Painel de atenção da tela inicial e indicadores da navegação: tudo calculado das mesmas contagens (`Pendencias`).
import { decide, administra, type Aba, type AreaId, type ChavePendencia, type Contexto, type Pendencias } from "./definicao";

export type LinhaDoPainel = { chave: string; texto: string; href: string };
export type EstadoDoPainel =
  | { estado: "linhas"; linhas: LinhaDoPainel[] }
  | { estado: "vazio"; mensagem: string }
  | { estado: "falha"; mensagem: string };

export const MENSAGEM_PAINEL_VAZIO = "Nada esperando por você agora.";
export const MENSAGEM_PAINEL_FALHA = "Não foi possível verificar agora.";

const plural = (n: number, um: string, varios: string): string => `${n} ${n === 1 ? um : varios}`;

/** Linhas do painel: só as que têm algo a fazer. As dos cultos (035) já chegam prontas e vêm depois do que é da própria pessoa. `null` (falha ao ler) vira aviso curto, sem erro técnico. */
export function linhasDoPainel(p: Pendencias | null, contexto: Contexto, dosCultos: readonly LinhaDoPainel[] = []): EstadoDoPainel {
  if (!p) return { estado: "falha", mensagem: MENSAGEM_PAINEL_FALHA };
  const linhas: LinhaDoPainel[] = [];
  if (p.escalasSemResposta > 0) {
    linhas.push({
      chave: "escalas",
      texto: `${plural(p.escalasSemResposta, "escala esperando", "escalas esperando")} sua resposta`,
      href: "/minhas-escalas",
    });
  }
  if (p.trocas > 0) {
    linhas.push({ chave: "trocas", texto: `${plural(p.trocas, "pedido de troca aguardando", "pedidos de troca aguardando")}`, href: "/pedidos-de-troca" });
  }
  if (p.consultasAguardando > 0) {
    linhas.push({ chave: "disponibilidade", texto: "Consulta de disponibilidade aguardando sua resposta", href: "/disponibilidade" });
  }
  linhas.push(...dosCultos);
  if (decide(contexto) && p.pedidosEntrada > 0) {
    linhas.push({ chave: "pedidos", texto: `${plural(p.pedidosEntrada, "pedido de entrada", "pedidos de entrada")} para decidir`, href: "/aprovacoes" });
  }
  if (administra(contexto) && p.contasNovas > 0) {
    linhas.push({ chave: "contas", texto: `${plural(p.contasNovas, "conta nova", "contas novas")} para aprovar`, href: "/aprovacoes" });
  }
  return linhas.length === 0 ? { estado: "vazio", mensagem: MENSAGEM_PAINEL_VAZIO } : { estado: "linhas", linhas };
}

/** Pendências de uma aba (0 quando a aba não tem indicador ou não há dados). */
export function contagemDaAba(p: Pendencias | null, aba: Aba): number {
  if (!p || !aba.pendencia) return 0;
  return p[aba.pendencia as ChavePendencia];
}

/** Pendências de um destino da navegação principal: só Escalas tem indicador (soma das suas abas). */
export function contagemDoDestino(p: Pendencias | null, area: AreaId): number {
  if (!p || area !== "escalas") return 0;
  return p.escalasSemResposta + p.trocas + p.consultasAguardando;
}
