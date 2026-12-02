// T061: desempenho (meta da spec: gerar em segundos). Cenário sintético FICTÍCIO de 5 datas e 40
// pessoas, com famílias, dependências e acúmulos; o gerador precisa terminar em menos de 2 segundos,
// sem estourar o limite de passos, e continuar sem violar regra obrigatória.
import { describe, expect, it } from "vitest";
import { gerar } from "@/lib/louvor/gerar";
import { regrasPadraoParaMotor } from "@/lib/louvor/regras-padrao";
import { verificar } from "@/lib/louvor/verificar";
import type { EscalaDoMes } from "@/lib/louvor/tipos";
import { criarCenario, criarSorteio, FUNCOES_DO_MODELO, type PessoaFabrica } from "./fabrica";
import { testarRegras } from "@/lib/louvor/teste-regras";
import { alterarRegra, comLimitePorFuncao } from "./regras-variantes";

function cenarioGrande(regras?: ReturnType<typeof regrasPadraoParaMotor>) {
  const sorteio = criarSorteio(2026);
  const instrumentos = ["Teclado", "Bateria", "Baixo", "Guitarra", "Violão"];
  const datas = ["2026-11-01", "2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29"];
  const pessoas: PessoaFabrica[] = [];
  for (let i = 1; i <= 40; i++) {
    const aptidoes: string[] = [];
    if (i % 3 !== 0) aptidoes.push("Vocal");
    if (i % 7 === 0) aptidoes.push("Ministro de Louvor");
    if (i % 5 === 0) aptidoes.push("Áudio");
    if (i % 11 === 0) aptidoes.push("Vocal 3");
    aptidoes.push(instrumentos[i % instrumentos.length]);
    if (i % 4 === 0) aptidoes.push(instrumentos[(i + 2) % instrumentos.length]);
    const disponivel = datas.filter(() => sorteio.chance(0.7));
    pessoas.push({
      nome: `Pessoa ${String(i).padStart(2, "0")}`, sexo: i % 2 === 0 ? "feminino" : "masculino", aptidoes, disponivel,
    });
  }
  const nome = (i: number) => `Pessoa ${String(i).padStart(2, "0")}`;
  return criarCenario({
    pessoas, datas, funcoes: FUNCOES_DO_MODELO,
    grupos: [{ nome: "Família A", integrantes: [nome(2), nome(3)] }, { nome: "Família B", integrantes: [nome(8), nome(9), nome(10)] },
             { nome: "Família C", integrantes: [nome(20), nome(21)] }],
    dependencias: [[nome(9), nome(8)], [nome(21), nome(20)]],
    excecoesAcumulo: [[nome(14), "Ministro de Louvor", "Violão"], [nome(28), "Ministro de Louvor", "Guitarra"]],
    hoje: "2026-10-30",
    regras,
  });
}

describe("desempenho do gerador", () => {
  it("5 datas e 40 pessoas em menos de 2 segundos, sem violar regra obrigatória", () => {
    const c = cenarioGrande();
    const inicio = performance.now();
    const resultado = gerar(c.dados, c.pedido);
    const ms = performance.now() - inicio;
    expect(ms, `levou ${Math.round(ms)} ms`).toBeLessThan(2000);
    expect(resultado.escalas).toHaveLength(5);

    const geradas: EscalaDoMes[] = resultado.escalas.map((e, i) => ({ id: `g${i}`, data: e.data, situacao: "rascunho", vagas: e.vagas }));
    expect(verificar({ ...c.dados, escalas: geradas }).violacoes).toEqual([]);
  });

  it("T007 (006): com limite mensal rígido e com dois limites por função, também em menos de 2 segundos", () => {
    const variantes = [
      alterarRegra(regrasPadraoParaMotor(), "limite_mensal", { classificacao: "obrigatoria" }),
      comLimitePorFuncao(regrasPadraoParaMotor(), "limite_audio", "Áudio", { maximoPorMes: 2 }),
    ];
    for (const regras of variantes) {
      const c = cenarioGrande(regras);
      const inicio = performance.now();
      const resultado = gerar(c.dados, c.pedido);
      const ms = performance.now() - inicio;
      expect(ms, `levou ${Math.round(ms)} ms`).toBeLessThan(2000);
      const geradas: EscalaDoMes[] = resultado.escalas.map((e, i) => ({ id: `g${i}`, data: e.data, situacao: "rascunho", vagas: e.vagas }));
      expect(verificar({ ...c.dados, escalas: geradas }).violacoes).toEqual([]);
    }
  });

  it("T050 (006): testar as regras (duas gerações) com 5 datas e 40 pessoas em menos de 6 segundos", () => {
    const c = cenarioGrande();
    const regrasEmEdicao = alterarRegra(regrasPadraoParaMotor(), "limite_mensal", { classificacao: "obrigatoria" });
    const inicio = performance.now();
    const r = testarRegras(c.dados, regrasEmEdicao, { consultaId: "consulta-1", datas: c.pedido.datas });
    const ms = performance.now() - inicio;
    expect(r.ok).toBe(true);
    expect(ms, `levou ${Math.round(ms)} ms`).toBeLessThan(6000);
  });
});
