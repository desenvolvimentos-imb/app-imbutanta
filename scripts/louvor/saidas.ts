// Saídas em texto (Markdown) dos scripts locais, escritas SÓ em dados-locais/saida/ (ignorada pelo
// git). Funções puras: recebem o retrato e o resultado e devolvem o texto.
import { formatarDataConsulta } from "../../src/lib/disponibilidade/datas";
import { rotuloDoMes } from "../../src/lib/louvor/mes";
import { montarConferencia, textoDaVagaEmAberto } from "../../src/lib/louvor/conferencia";
import { montarRelatorio } from "../../src/lib/louvor/relatorio";
import type { DadosLouvor, ResultadoGeracao } from "../../src/lib/louvor/tipos";

const nomeDe = (dados: DadosLouvor) => {
  const nomes = new Map(dados.pessoas.map((p) => [p.id, p.nome]));
  return (id: string | null) => (id === null ? "-" : (nomes.get(id) ?? id));
};

/** Uma tabela por data, com "-" nas vagas em aberto. */
export function escalasEmMarkdown(dados: DadosLouvor, resultado: ResultadoGeracao): string {
  const nome = nomeDe(dados);
  const partes = [`# Escalas geradas: ${rotuloDoMes(dados.mes)}`, ""];
  if (resultado.escalas.length === 0) partes.push("Nenhuma escala nova foi criada.", "");
  for (const e of resultado.escalas) {
    partes.push(`## ${formatarDataConsulta(e.data)}`, "", "| Vaga | Pessoa |", "|------|--------|");
    for (const v of e.vagas) partes.push(`| ${v.rotulo} | ${nome(v.pessoaId)} |`);
    partes.push("");
  }
  if (resultado.resumo.datasPuladas.length > 0) {
    partes.push(`Datas puladas (já têm escala publicada): ${resultado.resumo.datasPuladas.map(formatarDataConsulta).join("; ")}.`, "");
  }
  return partes.join("\n");
}

/** Limitações da geração agrupadas por data. */
export function limitacoesEmMarkdown(dados: DadosLouvor, resultado: ResultadoGeracao): string {
  const partes = [`# Limitações da geração: ${rotuloDoMes(dados.mes)}`, ""];
  if (resultado.limitacoes.length === 0) partes.push("Nenhuma limitação: todas as vagas principais foram preenchidas.", "");
  let dataAtual = "";
  for (const l of resultado.limitacoes) {
    if (l.data !== dataAtual) {
      dataAtual = l.data;
      partes.push(`## ${formatarDataConsulta(l.data)}`, "");
    }
    const marca = l.gravidade === "decisao_do_lider" ? " **(decisão do líder)**" : "";
    partes.push(`- **${l.vaga ?? "Regra"}**${marca}: ${l.motivo}`);
  }
  partes.push("");
  return partes.join("\n");
}

/** Retrato como ficaria o mês depois da geração: as escalas existentes (sem os rascunhos substituídos) mais as geradas. */
export function dadosDepoisDaGeracao(dados: DadosLouvor, datasDoPedido: string[], resultado: ResultadoGeracao): DadosLouvor {
  const mantidas = dados.escalas.filter((e) => !(datasDoPedido.includes(e.data) && e.situacao === "rascunho"));
  const geradas = resultado.escalas.map((e) => ({ id: `gerada-${e.data}`, data: e.data, situacao: "rascunho" as const, vagas: e.vagas }));
  return { ...dados, escalas: [...mantidas, ...geradas] };
}

/** Relatório de participações do mês: todos os participantes, inclusive com zero. */
export function relatorioEmMarkdown(dados: DadosLouvor, datasDoPedido: string[], resultado: ResultadoGeracao): string {
  const linhas = montarRelatorio(dadosDepoisDaGeracao(dados, datasDoPedido, resultado));
  const partes = [`# Relatório de participações: ${rotuloDoMes(dados.mes)}`, "", "| Nome | Participações | Observações |", "|------|---------------|-------------|"];
  for (const l of linhas) partes.push(`| ${l.nome} | ${l.participacoes} | ${l.observacoes.replace(/\n/g, "<br>").replace(/\|/g, "\\|")} |`);
  partes.push("");
  return partes.join("\n");
}

const SITUACAO = { sem_pendencias: "Sem pendências", com_excecoes_do_lider: "Com exceções do líder", com_pendencias: "Com pendências" } as const;

/** Conferência do mês: regras descumpridas, preferências flexibilizadas e vagas em aberto. */
export function conferenciaEmMarkdown(dados: DadosLouvor, datasDoPedido: string[], resultado: ResultadoGeracao): string {
  const c = montarConferencia(dadosDepoisDaGeracao(dados, datasDoPedido, resultado));
  const lista = (itens: string[], vazio: string) => (itens.length === 0 ? [vazio] : itens.map((t) => `- ${t}`));
  return [
    `# Conferência do mês: ${rotuloDoMes(dados.mes)}`, "", `**Situação: ${SITUACAO[c.situacao]}**`, "",
    "## Regras obrigatórias descumpridas", "", ...lista(c.violacoes.map((v) => v.texto), "Nenhuma."), "",
    "## Preferências flexibilizadas", "", ...lista(c.flexibilizacoes.map((f) => f.texto), "Nenhuma."), "",
    "## Vagas em aberto (informativo)", "", ...lista(c.vagasEmAberto.map(textoDaVagaEmAberto), "Nenhuma."), "",
  ].join("\n");
}
