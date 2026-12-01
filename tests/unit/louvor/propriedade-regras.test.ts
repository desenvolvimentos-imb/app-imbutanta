// T007 (006): TESTE DE PROPRIEDADE com conjuntos de regras VARIADOS. Como em `propriedade.test.ts`, mas
// as regras mudam: limite mensal rígido, limite por função novo (rígido e em preferência), composição
// diferente e mais de uma vaga por culto. Para cada cenário fictício de semente fixa vale SEMPRE:
//   1. o gerador não cria violação obrigatória nova (quem confere é `verificar`, independente do gerador);
//   2. rodar duas vezes dá o mesmo resultado.
import { describe, expect, it } from "vitest";
import { gerar } from "@/lib/louvor/gerar";
import { regrasPadraoParaMotor } from "@/lib/louvor/regras-padrao";
import type { DadosLouvor, EscalaDoMes, Regra } from "@/lib/louvor/tipos";
import { verificar } from "@/lib/louvor/verificar";
import { cenarioAleatorio, criarSorteio } from "./fabrica";
import { alterarRegra, comLimitePorFuncao } from "./regras-variantes";

const SEMENTES_POR_VARIANTE = 60;
const TEMPO_MAXIMO = 120_000;

const padrao = regrasPadraoParaMotor();

const VARIANTES: { nome: string; regras: Regra[] }[] = [
  { nome: "limite mensal rígido", regras: alterarRegra(padrao, "limite_mensal", { classificacao: "obrigatoria" }) },
  { nome: "dois limites por função (Vocal 3 e Áudio)", regras: comLimitePorFuncao(padrao, "limite_audio", "Áudio", { maximoPorMes: 2 }) },
  {
    nome: "limite por função em preferência (Teclado)",
    regras: comLimitePorFuncao(padrao, "limite_teclado", "Teclado", { maximoPorMes: 1, classificacao: "preferencia", podeUltrapassarPara: ["vaga_principal"] }),
  },
  { nome: "composição 1 feminino + 2 masculinos", regras: alterarRegra(padrao, "composicao_vocal", { parametros: { feminino: 1, masculino: 2 } }) },
  { nome: "até duas vagas por culto", regras: alterarRegra(padrao, "uma_funcao_por_culto", { parametros: { maximo_vagas_por_culto: 2 } }) },
];

function comResultado(dados: DadosLouvor, datasDoPedido: string[], resultado: ReturnType<typeof gerar>): DadosLouvor {
  const geradas: EscalaDoMes[] = resultado.escalas.map((e, i) => ({ id: `gerada-${i}`, data: e.data, situacao: "rascunho", vagas: e.vagas }));
  const geradasNasDatas = new Set(geradas.map((e) => e.data));
  const mantidas = dados.escalas.filter(
    (e) => !(datasDoPedido.includes(e.data) && (e.situacao === "rascunho" || geradasNasDatas.has(e.data))),
  );
  return { ...dados, escalas: [...mantidas, ...geradas] };
}

const chave = (v: { codigo: string; data: string; pessoaId: string | null; dados: Record<string, unknown> }) =>
  `${v.codigo}|${v.data}|${v.pessoaId}|${String(v.dados.motivo ?? "")}`;

describe("propriedade com regras variadas: o gerador nunca viola regra obrigatória", () => {
  for (const variante of VARIANTES) {
    it(`${variante.nome}: ${SEMENTES_POR_VARIANTE} cenários de semente fixa, sem violação nova e determinístico`, () => {
      const falhas: string[] = [];
      for (let semente = 1; semente <= SEMENTES_POR_VARIANTE; semente++) {
        const base = cenarioAleatorio(criarSorteio(semente));
        const c = { ...base, dados: { ...base.dados, regras: variante.regras } };
        const resultado = gerar(c.dados, c.pedido);
        const antes = verificar({
          ...c.dados,
          escalas: c.dados.escalas.filter((e) => !(c.pedido.datas.includes(e.data) && e.situacao === "rascunho")),
        });
        const jaExistiam = new Set(antes.violacoes.map(chave));
        const depois = verificar(comResultado(c.dados, c.pedido.datas, resultado));
        const novas = depois.violacoes.filter((v) => !jaExistiam.has(chave(v)));
        if (novas.length > 0) falhas.push(`semente ${semente}: ${JSON.stringify(novas.slice(0, 2))}`);
        if (JSON.stringify(gerar(c.dados, c.pedido)) !== JSON.stringify(resultado)) falhas.push(`semente ${semente}: resultado diferente na 2ª execução`);
        if (falhas.length >= 3) break;
      }
      expect(falhas).toEqual([]);
    }, TEMPO_MAXIMO);
  }
});
