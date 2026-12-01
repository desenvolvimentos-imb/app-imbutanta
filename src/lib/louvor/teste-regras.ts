// TESTE DE REGRAS (006, research.md decisão 5): roda a geração duas vezes, em memória, com exatamente os
// mesmos dados: uma vez com as regras VIGENTES (as que vieram no retrato) e outra com as regras EM EDIÇÃO.
// Nada é gravado: o motor é puro (sem banco, rede, relógio nem sorteio), então "testar" é só calcular. O
// relatório de cada lado considera as escalas já existentes do mês junto com as geradas.
import { compararResultados, type DiferencasDoTeste, type ResultadoComRelatorio } from "./comparar-resultados";
import { ErroGeracao, gerar } from "./gerar";
import { validarPedido } from "./pedido";
import { ErroRegra } from "./regras";
import { montarRelatorio } from "./relatorio";
import type { DadosLouvor, EscalaDoMes, Pedido, ProblemaDoPedido, Regra, ResultadoGeracao } from "./tipos";

/** O teste não pede ministros (o motor sugere de forma equilibrada, igual nos dois lados), evento nem horário. */
export type PedidoDoTeste = { consultaId: string; datas: string[] };

export type ResultadoDoTeste = {
  vigente: ResultadoComRelatorio;
  edicao: ResultadoComRelatorio;
  diferencas: DiferencasDoTeste;
};

export type RespostaDoTeste =
  | { ok: true; resultado: ResultadoDoTeste }
  | { ok: false; erros: ProblemaDoPedido[] };

/** Retrato em que as escalas das datas geradas são as GERADAS (substituem os rascunhos; publicadas ficam). */
export function aplicarResultado(dados: DadosLouvor, datasDoPedido: string[], resultado: ResultadoGeracao): DadosLouvor {
  const geradas: EscalaDoMes[] = resultado.escalas.map((e, i) => ({
    id: `teste-${i}`, data: e.data, situacao: "rascunho", vagas: e.vagas,
  }));
  const geradasNasDatas = new Set(geradas.map((e) => e.data));
  const mantidas = dados.escalas.filter(
    (e) => !(datasDoPedido.includes(e.data) && (e.situacao === "rascunho" || geradasNasDatas.has(e.data))),
  );
  return { ...dados, escalas: [...mantidas, ...geradas] };
}

function lado(dados: DadosLouvor, pedido: Pedido): ResultadoComRelatorio {
  const resultado = gerar(dados, pedido);
  return {
    escalas: resultado.escalas,
    limitacoes: resultado.limitacoes,
    flexibilizacoes: resultado.flexibilizacoes,
    relatorio: montarRelatorio(aplicarResultado(dados, pedido.datas, resultado)),
  };
}

/**
 * `retrato` traz as regras vigentes em `dados.regras`; `regrasEmEdicao` são as regras ATIVAS da versão em
 * edição. Só `regras` muda entre os dois lados. Não altera a entrada.
 */
export function testarRegras(retrato: DadosLouvor, regrasEmEdicao: Regra[], pedido: PedidoDoTeste): RespostaDoTeste {
  const completo: Pedido = { consultaId: pedido.consultaId, datas: pedido.datas, evento: "Teste", horario: "19:00", ministros: [] };
  const validacao = validarPedido(retrato, completo);
  if (validacao.erros.length > 0) return { ok: false, erros: validacao.erros };

  try {
    const vigente = lado(retrato, completo);
    const edicao = lado({ ...retrato, regras: regrasEmEdicao }, completo);
    const nomes = new Map(retrato.pessoas.map((p) => [p.id, p.nome]));
    return {
      ok: true,
      resultado: { vigente, edicao, diferencas: compararResultados(vigente, edicao, (id) => nomes.get(id) ?? id) },
    };
  } catch (e) {
    if (e instanceof ErroGeracao || e instanceof ErroRegra) return { ok: false, erros: [{ codigo: "geracao", mensagem: e.message }] };
    throw e;
  }
}
