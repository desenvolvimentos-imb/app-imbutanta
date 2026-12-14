// A ordem e as linhas da visão geral dos ministérios (feature 020). Puro (vale na tela e na impressão). A ordem inicial é SEMPRE alfabética; as outras são escolha
// de quem consulta, para ver o que precisa de atenção. O desempate é o nome, então a ordem é estável. Nada aqui marca ministério como "melhor" ou "pior".
import type { LinhaVisaoGeral } from "./tipos";

export const ORDENS = {
  alfabetica: { rotulo: "Ordem alfabética (padrão)", comparar: (): number => 0 },
  pendentes: { rotulo: "Respostas pendentes (maior número primeiro)", comparar: (a: LinhaVisaoGeral, b: LinhaVisaoGeral) => b.respostas_pendentes - a.respostas_pendentes },
  trocas: { rotulo: "Pedidos de troca em aberto (maior número primeiro)", comparar: (a: LinhaVisaoGeral, b: LinhaVisaoGeral) => b.trocas_em_aberto - a.trocas_em_aberto },
  vagas: { rotulo: "Vagas preenchidas (menor número primeiro)", comparar: (a: LinhaVisaoGeral, b: LinhaVisaoGeral) => a.vagas_preenchidas - b.vagas_preenchidas },
} as const;
export type ChaveOrdem = keyof typeof ORDENS;

const porNome = (a: LinhaVisaoGeral, b: LinhaVisaoGeral) => a.nome.localeCompare(b.nome, "pt-BR");

export function ordenarVisaoGeral(linhas: LinhaVisaoGeral[], ordem: ChaveOrdem): LinhaVisaoGeral[] {
  return [...linhas].sort((a, b) => ORDENS[ordem].comparar(a, b) || porNome(a, b));
}

export const COLUNAS_VISAO_GERAL: { chave: string; titulo: string; numerica?: boolean }[] = [
  { chave: "nome", titulo: "Ministério" },
  { chave: "vagas", titulo: "Vagas preenchidas (de vagas totais)", numerica: true },
  { chave: "pendentes", titulo: "Respostas pendentes", numerica: true },
  { chave: "trocas", titulo: "Pedidos de troca em aberto", numerica: true },
];

export function linhasDaVisaoGeral(linhas: LinhaVisaoGeral[]) {
  return linhas.map((m) => ({
    chave: m.ministerio_id,
    celulas: { nome: m.nome, vagas: `${m.vagas_preenchidas} de ${m.vagas_total}`, pendentes: m.respostas_pendentes, trocas: m.trocas_em_aberto },
  }));
}
