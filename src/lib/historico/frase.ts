// A frase de cada atividade em português claro (029): "Maria Souza excluiu o estudo “Romanos 8”".
import { TIPOS, VERBOS, NOME_CONTA_EXCLUIDA, NOME_SISTEMA } from "./rotulos";
import type { LinhaDoHistorico } from "./tipos";

export function nomeDoAutor(l: Pick<LinhaDoHistorico, "autor_tipo" | "autor_nome">): string {
  if (l.autor_tipo === "sistema") return NOME_SISTEMA;
  if (l.autor_tipo === "excluida" || !l.autor_nome) return NOME_CONTA_EXCLUIDA;
  return l.autor_nome;
}

export function fraseDaAtividade(l: LinhaDoHistorico): string {
  const autor = nomeDoAutor(l);
  const verbo = VERBOS[l.acao] ?? l.acao;
  if (l.acao === "entrou") return `${autor} entrou no app`;
  if (l.acao === "limpou") return `${autor} apagou os registros com mais de 24 meses`;
  const tipo = TIPOS[l.tipo_item] ?? "o item";
  const nome = l.nome_item ? ` “${l.nome_item}”` : "";
  let alvo = "";
  if (l.tem_alvo && l.tipo_item !== "conta" && l.tipo_item !== "dados_conta") alvo = ` de ${l.alvo_excluido || !l.alvo_nome ? NOME_CONTA_EXCLUIDA : l.alvo_nome}`;
  if (l.tipo_item === "conta") alvo = ` de ${l.alvo_excluido || !l.alvo_nome ? NOME_CONTA_EXCLUIDA : l.alvo_nome}`;
  const resumo = l.resumo && Object.keys(l.resumo).length > 0 ? `: ${textoDoResumo(l.resumo)}` : "";
  return `${autor} ${verbo} ${tipo}${nome}${alvo}${resumo}`.replace(/\s+/g, " ").trim();
}

const ROTULO_RESUMO: Record<string, string> = { mes: "mês", escalas: "escalas", vagas: "vagas", puladas: "puladas", linhas: "linhas", registros: "registros", filtros: "filtros" };

export function textoDoResumo(resumo: Record<string, unknown>): string {
  return Object.entries(resumo)
    .filter(([, v]) => typeof v === "string" || typeof v === "number")
    .map(([k, v]) => `${v} ${ROTULO_RESUMO[k] ?? k}`)
    .join(", ");
}

/** Dia em Brasília, no formato `AAAA-MM-DD`, para agrupar a lista. */
export function diaDeBrasilia(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date(iso));
}

export function horaDeBrasilia(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function dataEHoraDeBrasilia(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function rotuloDoDia(dia: string, hoje = diaDeBrasilia(new Date().toISOString())): string {
  if (dia === hoje) return "Hoje";
  const ontem = diaDeBrasilia(new Date(new Date(`${hoje}T12:00:00Z`).getTime() - 86_400_000).toISOString());
  if (dia === ontem) return "Ontem";
  const [a, m, d] = dia.split("-");
  return `${d}/${m}/${a}`;
}

export type GrupoDoDia = { dia: string; rotulo: string; linhas: LinhaDoHistorico[] };

export function agruparPorDia(linhas: LinhaDoHistorico[], hoje?: string): GrupoDoDia[] {
  const grupos: GrupoDoDia[] = [];
  for (const l of linhas) {
    const dia = diaDeBrasilia(l.criado_em);
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.dia === dia) ultimo.linhas.push(l);
    else grupos.push({ dia, rotulo: rotuloDoDia(dia, hoje), linhas: [l] });
  }
  return grupos;
}
