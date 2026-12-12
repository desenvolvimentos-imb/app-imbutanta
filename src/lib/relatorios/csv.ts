// A planilha (CSV) dos relatórios (feature 020, RF-025, decisão D11): SÓ números agregados da tela. Não importa nem recebe o equilíbrio das escalas e não tem
// nomes de pessoas (só nomes de ministério, de escala, de consulta, de estudo e de trilha). UTF-8 com BOM e separador ";" para abrir direto no Excel em português.
import { formatarData } from "./periodo";
import type { RelatorioSemNomes } from "./consultas";
import { NUMEROS, TEXTOS, textoTotalConclusao, textoTotalQuiz } from "./texto";

const BOM = "﻿";

/** Uma célula: aspas duplicadas, e texto que começa com = + - @ ganha um apóstrofo (planilhas o tratariam como fórmula). */
export function celula(valor: string | number | null | undefined): string {
  let texto = valor === null || valor === undefined ? "" : String(valor);
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return /[;"\n\r]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

type Linha = (string | number | null | undefined)[];

function linhasDoRelatorio(r: RelatorioSemNomes): Linha[] {
  const linhas: Linha[] = [
    ["Relatório para a liderança"],
    ["Escopo", r.escopoNome],
    ["Período", `${formatarData(r.de)} a ${formatarData(r.ate)}`],
    [],
  ];

  if (r.visaoGeral) {
    linhas.push(["Visão geral dos ministérios"], [TEXTOS.alertaComparacao], ["Ministério", "Vagas preenchidas", "Vagas totais", "Respostas pendentes", "Pedidos de troca em aberto"]);
    for (const m of r.visaoGeral) linhas.push([m.nome, m.vagas_preenchidas, m.vagas_total, m.respostas_pendentes, m.trocas_em_aberto]);
    return linhas;
  }

  if (r.resumo) {
    const s = r.resumo;
    const num = (n: { nome: string; formula: string }, valor: string | number | null) => [n.nome, valor ?? TEXTOS.nadaNestePeriodo, n.formula];
    linhas.push(["Escalas", "Valor", "Como foi calculado"]);
    linhas.push(num(NUMEROS.publicadas, s.escalas.publicadas), num(NUMEROS.canceladas, s.escalas.canceladas), num(NUMEROS.rascunho, s.escalas.rascunho));
    linhas.push(num(NUMEROS.vagasTotal, s.vagas.total), num(NUMEROS.vagasPreenchidas, s.vagas.preenchidas), num(NUMEROS.vagasSemPessoa, s.vagas.sem_pessoa));
    linhas.push(num(NUMEROS.vagasPercentual, s.vagas.percentual === null ? null : `${s.vagas.percentual}%`));
    linhas.push(num(NUMEROS.confirmadas, s.respostas.confirmadas), num(NUMEROS.pendentes, s.respostas.pendentes), num(NUMEROS.recusadas, s.respostas.recusadas));
    linhas.push(num(NUMEROS.trocasFeitos, s.trocas.feitos), num(NUMEROS.trocasResolvidos, s.trocas.resolvidos), num(NUMEROS.trocasAbertos, s.trocas.em_aberto), num(NUMEROS.trocasRecusados, s.trocas.recusados));
    linhas.push([], ["Pessoas do ministério (totais)", "Valor", "Como foi calculado"]);
    linhas.push(num(NUMEROS.ativos, s.pessoas.ativos), num(NUMEROS.pedidosEntrada, s.pessoas.pedidos_pendentes), num(NUMEROS.entradas, s.pessoas.entradas), num(NUMEROS.saidas, s.pessoas.saidas));
    linhas.push([TEXTOS.notaSaidas]);
  }

  linhas.push([], ["Escalas dos próximos 14 dias com pendência", "Data", "Vagas sem pessoa", "Respostas pendentes"]);
  if (r.pendencias.length === 0) linhas.push([TEXTOS.semPendencias]);
  for (const p of r.pendencias) linhas.push([p.evento, formatarData(p.data), p.vagas_sem_pessoa, p.respostas_pendentes]);

  linhas.push([], ["Consultas de disponibilidade", "Situação", "Percentual que respondeu", "Respostas que faltam"]);
  if (r.disponibilidade.length === 0) linhas.push([TEXTOS.semConsultas]);
  for (const c of r.disponibilidade)
    linhas.push([c.titulo, c.aberta ? "Aberta" : "Encerrada", c.percentual_respondido === null ? "—" : `${c.percentual_respondido}%`, c.faltam ?? ""]);

  if (r.estudos) {
    linhas.push([], ["Estudos, trilhas e quizzes", "Tipo", "Totais"]);
    for (const e of r.estudos.estudos) linhas.push([e.titulo, "Estudo", textoTotalConclusao(e.total)]);
    for (const t of r.estudos.trilhas) linhas.push([t.nome, "Trilha", textoTotalConclusao(t.total)]);
    for (const q of r.estudos.quizzes) linhas.push([q.titulo, "Quiz", textoTotalQuiz(q.total)]);
  }
  return linhas;
}

export function montarCsv(r: RelatorioSemNomes): string {
  return BOM + linhasDoRelatorio(r).map((l) => l.map(celula).join(";")).join("\r\n") + "\r\n";
}
