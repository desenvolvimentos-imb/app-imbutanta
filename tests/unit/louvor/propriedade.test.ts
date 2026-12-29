// T039: TESTE DE PROPRIEDADE. Em vez de escolher casos à mão, fabrica 300 cenários fictícios com um
// sorteio de SEMENTE FIXA (por isso repetível) e confere o que deve valer SEMPRE:
//   1. nenhuma regra obrigatória é violada (quem confere é `verificar`, escrito separado do gerador);
//   2. rodar duas vezes dá o mesmo resultado.
// Se um dia o gerador quebrar uma regra num caso que ninguém imaginou, o teste imprime a semente e o
// cenário (fictício) para reproduzir.
import { describe, expect, it } from "vitest";
import { gerar } from "@/lib/louvor/gerar";
import { verificar } from "@/lib/louvor/verificar";
import type { DadosLouvor, EscalaDoMes } from "@/lib/louvor/tipos";
import { cenarioAleatorio, criarSorteio } from "./fabrica";

const CENARIOS = 300;

/** Retrato em que as escalas das datas geradas são as GERADAS (substituem os rascunhos). */
function comResultado(dados: DadosLouvor, datasDoPedido: string[], resultado: ReturnType<typeof gerar>): DadosLouvor {
  const geradas: EscalaDoMes[] = resultado.escalas.map((e, i) => ({
    id: `gerada-${i}`, data: e.data, situacao: "rascunho", vagas: e.vagas,
  }));
  const geradasNasDatas = new Set(geradas.map((e) => e.data));
  const mantidas = dados.escalas.filter(
    (e) => !(datasDoPedido.includes(e.data) && (e.situacao === "rascunho" || geradasNasDatas.has(e.data))),
  );
  return { ...dados, escalas: [...mantidas, ...geradas] };
}

// Cada mês é montado várias vezes (037): são ~20 s para os 300 cenários na máquina local e mais no CI.
const TEMPO_MAXIMO = 120_000;

/** Um resultado por semente, aproveitado pelos dois testes. */
const resultados = new Map<number, { c: ReturnType<typeof cenarioAleatorio>; r: ReturnType<typeof gerar> }>();
function daSemente(semente: number) {
  let guardado = resultados.get(semente);
  if (!guardado) {
    const c = cenarioAleatorio(criarSorteio(semente));
    guardado = { c, r: gerar(c.dados, c.pedido) };
    resultados.set(semente, guardado);
  }
  return guardado;
}

describe("propriedade: o gerador nunca viola regra obrigatória", () => {
  it(`vale para ${CENARIOS} cenários fictícios de semente fixa`, () => {
    const falhas: string[] = [];
    for (let semente = 1; semente <= CENARIOS; semente++) {
      const { c, r: resultado } = daSemente(semente);
      // Escalas já existentes (aleatórias) podem violar regras por conta própria; o que o gerador não
      // pode é CRIAR violação nova. Comparamos as violações de antes (sem os rascunhos que serão
      // substituídos) com as de depois.
      const antes = verificar({ ...c.dados, escalas: c.dados.escalas.filter((e) => !(c.pedido.datas.includes(e.data) && e.situacao === "rascunho")) });
      const chave = (v: { codigo: string; data: string; pessoaId: string | null; dados: Record<string, unknown> }) =>
        `${v.codigo}|${v.data}|${v.pessoaId}|${String(v.dados.motivo ?? "")}`;
      const jaExistiam = new Set(antes.violacoes.map(chave));
      const depois = verificar(comResultado(c.dados, c.pedido.datas, resultado));
      const novas = depois.violacoes.filter((v) => !jaExistiam.has(chave(v)));
      if (novas.length > 0) {
        falhas.push(`semente ${semente}: ${JSON.stringify(novas.slice(0, 3))}`);
      }
      // Repetir uma em cada cinco basta: `determinismo.test.ts` cobre o resto.
      if (semente % 5 === 0 && JSON.stringify(gerar(c.dados, c.pedido)) !== JSON.stringify(resultado)) falhas.push(`semente ${semente}: resultado diferente na 2ª execução`);
      if (falhas.length >= 5) break;
    }
    expect(falhas).toEqual([]);
  }, TEMPO_MAXIMO);
});

describe("propriedade: preferências sempre justificadas", () => {
  it(`em ${CENARIOS} cenários, toda participação acima do limite tem justificativa e toda flexibilização tem motivo`, () => {
    const falhas: string[] = [];
    for (let semente = 1; semente <= CENARIOS; semente++) {
      const { c, r } = daSemente(semente);
      for (const f of r.flexibilizacoes) {
        if (f.codigo === "acima_do_limite" && f.dados.motivo === "outra") {
          falhas.push(`semente ${semente}: participação acima do limite sem justificativa (${JSON.stringify(f)})`);
        }
        if (f.codigo !== "audio_incompleto" && f.codigo !== "acima_do_limite" && !f.dados.motivo) {
          falhas.push(`semente ${semente}: flexibilização sem motivo (${JSON.stringify(f)})`);
        }
        if (f.data === null || !c.pedido.datas.includes(f.data)) {
          falhas.push(`semente ${semente}: flexibilização fora das datas geradas`);
        }
      }
      // Quem nunca é chamado de indisponível sem ter marcado indisponível: o motivo "indisponivel" só
      // vale para quem de fato marcou.
      for (const f of r.flexibilizacoes) {
        if ((f.codigo === "familia_separada" || f.codigo === "requerida_sem_dependente") && f.dados.motivo === "indisponivel") {
          // confere nos dados: alguém do grupo/dependência marcou indisponível nessa data
          const marcou = c.dados.consultas.some((q) => q.datas.some((d) => d.data === f.data && Object.values(d.respostas).includes("indisponivel")));
          if (!marcou) falhas.push(`semente ${semente}: motivo "indisponivel" sem ninguém ter marcado indisponível`);
        }
      }
      if (falhas.length >= 5) break;
    }
    expect(falhas).toEqual([]);
  }, TEMPO_MAXIMO);
});
