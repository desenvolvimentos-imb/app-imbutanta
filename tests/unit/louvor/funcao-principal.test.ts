// 036: na geração, quem tem a função como PRINCIPAL entra primeiro; a secundária só cobre a falta. Casos pequenos, um por
// decisão, e uma propriedade sobre cenários de semente fixa conferida por `verificar` (escrito separado do gerador).
import { describe, expect, it } from "vitest";
import { gerar } from "@/lib/louvor/gerar";
import { regrasPadraoParaMotor } from "@/lib/louvor/regras-padrao";
import { explicarAusencia } from "@/lib/louvor/relatorio";
import { TERMOS_DA_ORDEM } from "@/lib/louvor/tipos-regra";
import { textoDaFlexibilizacao } from "@/lib/louvor/textos";
import type { DadosLouvor, EscalaGerada } from "@/lib/louvor/tipos";
import { verificar } from "@/lib/louvor/verificar";
import { cenarioAleatorio, criarCenario, criarSorteio, type OpcoesCenario } from "./fabrica";

const [D1, D2, D3] = ["2026-11-08", "2026-11-15", "2026-11-22"];
const sec = (funcao: string) => ({ funcao, tipo: "secundaria" as const });

function gerarCom(o: OpcoesCenario) {
  const c = criarCenario(o);
  const r = gerar(c.dados, c.pedido);
  const quem = (data: string, rotulo: string) => {
    const id = r.escalas.find((e) => e.data === data)!.vagas.find((v) => v.rotulo === rotulo)!.pessoaId;
    return id && c.nomeDaPessoa(id);
  };
  return { r, quem };
}

describe("função principal antes da secundária", () => {
  it("com alguém da principal disponível, a secundária não entra", () => {
    const { quem } = gerarCom({ datas: [D1], pessoas: [
      { nome: "Ana", aptidoes: [sec("Bateria")] },
      { nome: "Zeca", aptidoes: ["Bateria"] },
    ] });
    expect(quem(D1, "Bateria")).toBe("Zeca");
  });

  it("sem ninguém da principal disponível na data, a secundária cobre a falta", () => {
    const { quem } = gerarCom({ datas: [D1, D2], pessoas: [
      { nome: "Ana", aptidoes: [sec("Bateria")] },
      { nome: "Zeca", aptidoes: ["Bateria"], indisponivel: [D2] },
    ] });
    expect([quem(D1, "Bateria"), quem(D2, "Bateria")]).toEqual(["Zeca", "Ana"]);
  });

  it("vale mais do que o equilíbrio: a principal entra mesmo já tendo mais participações", () => {
    const { quem } = gerarCom({ datas: [D2], datasDoPedido: [D2], pessoas: [
      { nome: "Ana", aptidoes: [sec("Bateria")] },
      { nome: "Zeca", aptidoes: ["Bateria"] },
    ], escalasExistentes: [{ data: D1, situacao: "publicada", vagas: [{ funcao: "Bateria", pessoa: "Zeca" }] }] });
    expect(quem(D2, "Bateria")).toBe("Zeca");
  });

  it("mas não passa por cima do limite: no terceiro culto entra a secundária", () => {
    const { r, quem } = gerarCom({ datas: [D1, D2, D3], pessoas: [
      { nome: "Ana", aptidoes: [sec("Bateria")] },
      { nome: "Zeca", aptidoes: ["Bateria"] },
    ] });
    expect([D1, D2, D3].map((d) => quem(d, "Bateria")).sort()).toEqual(["Ana", "Zeca", "Zeca"]);
    expect(r.flexibilizacoes.filter((f) => f.codigo === "acima_do_limite")).toEqual([]);
  });

  it("cada um na sua principal: quem toca duas coisas fica na principal e a secundária dela fica com outra pessoa", () => {
    const { quem } = gerarCom({ datas: [D1], pessoas: [
      { nome: "Ana", aptidoes: ["Teclado", sec("Violão")] },
      { nome: "Zeca", aptidoes: ["Violão", sec("Teclado")] },
    ] });
    expect([quem(D1, "Teclado"), quem(D1, "Violão")]).toEqual(["Ana", "Zeca"]);
  });

  it("a secundária nunca é motivo para deixar vaga vazia: uma pessoa só, duas funções faltando", () => {
    const { quem } = gerarCom({ datas: [D1], pessoas: [{ nome: "Ana", aptidoes: [sec("Violão")] }] });
    expect(quem(D1, "Violão")).toBe("Ana");
  });

  it("vagas complementares (Áudio 2 e Vocal 3): principal primeiro, secundária se faltar", () => {
    const { quem } = gerarCom({ datas: [D1], pessoas: [
      { nome: "Ana", aptidoes: [sec("Áudio")] },
      { nome: "Bia", aptidoes: [sec("Vocal 3")] },
      { nome: "Zeca", aptidoes: ["Áudio"] },
    ] });
    expect([quem(D1, "Áudio 1"), quem(D1, "Áudio 2"), quem(D1, "Vocal 3")]).toEqual(["Zeca", "Ana", "Bia"]);
    const comMais = gerarCom({ datas: [D1], pessoas: [
      { nome: "Ana", aptidoes: [sec("Áudio")] },
      { nome: "Bia", aptidoes: [sec("Vocal 3")] },
      { nome: "Zeca", aptidoes: ["Áudio"] },
      { nome: "Yara", aptidoes: ["Áudio"] },
      { nome: "Vera", aptidoes: ["Vocal 3"] },
    ] });
    expect([comMais.quem(D1, "Áudio 1"), comMais.quem(D1, "Áudio 2")].sort()).toEqual(["Yara", "Zeca"]);
    expect(comMais.quem(D1, "Vocal 3")).toBe("Vera");
  });

  it("se o líder puser o limite e o equilíbrio em primeiro, a secundária continua cobrindo a falta", () => {
    const outros = TERMOS_DA_ORDEM.filter((t) => t !== "limite_e_equilibrio");
    const regras = regrasPadraoParaMotor().map((r) => (r.codigo === "ordem_de_conflito"
      ? { ...r, parametros: { ...r.parametros, ordem: ["obrigatorias", "limite_e_equilibrio", ...outros] } } : r));
    const { quem } = gerarCom({ datas: [D1], regras, pessoas: [
      { nome: "Ana", aptidoes: [sec("Bateria")] },
      { nome: "Bia", aptidoes: [sec("Áudio")] },
    ] });
    expect([quem(D1, "Bateria"), quem(D1, "Áudio 1")]).toEqual(["Ana", "Bia"]);
  });
});

describe("a explicação de quem ficou de fora diz a verdade", () => {
  const escalas = [{ data: D1, vagas: [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Zeca" }, { funcao: "Violão", rotulo: "Violão", pessoa: "Yara" }] }];
  const outros = [{ nome: "Zeca", aptidoes: ["Bateria"] }, { nome: "Yara", aptidoes: ["Violão"] }];
  const motivo = (aptidoes: OpcoesCenario["pessoas"][number]["aptidoes"]) => {
    const c = criarCenario({ datas: [D1], pessoas: [{ nome: "Ana", aptidoes }, ...outros], escalasExistentes: escalas });
    return explicarAusencia(c.dados, c.idPessoa("Ana"));
  };

  it("relatório: perdeu para a principal, para quem participou menos, ou as duas coisas", () => {
    expect(motivo([sec("Bateria")])).toMatch(/ficaram com quem as tem como principal/);
    expect(motivo(["Bateria"])).toMatch(/pessoas com menos participações/);
    expect(motivo([sec("Bateria"), "Violão"])).toMatch(/por quem as tem como principal ou tem menos participações/);
  });

  it("família separada: o motivo é a função principal, não o equilíbrio", () => {
    const c = criarCenario({ datas: [D1], pessoas: [{ nome: "Ana", aptidoes: [sec("Bateria")] }, ...outros], escalasExistentes: escalas,
      grupos: [{ nome: "Família", integrantes: ["Ana", "Yara"] }] });
    const f = verificar(c.dados).flexibilizacoes.find((x) => x.codigo === "familia_separada")!;
    expect(textoDaFlexibilizacao(f, c.nomeDaPessoa)).toMatch(/Ana ficou de fora porque as vagas ficaram com quem tem a função como principal/);
  });
});

describe("propriedade: nenhuma secundária ocupa a vaga de uma principal que poderia estar nela", () => {
  it("vale para 300 cenários fictícios de semente fixa", () => {
    const falhas: string[] = [];
    let secundariasEscaladas = 0;
    for (let semente = 1; semente <= 300; semente++) {
      const sorteio = criarSorteio(semente);
      const c = cenarioAleatorio(sorteio);
      // Metade das aptidões vira secundária: a fábrica sozinha quase não as sorteia.
      const dados: DadosLouvor = { ...c.dados, pessoas: c.dados.pessoas.map((p) => ({
        ...p,
        // Cada função uma vez só, como o banco garante.
        aptidoes: p.aptidoes.filter((a, i) => p.aptidoes.findIndex((b) => b.funcaoId === a.funcaoId) === i)
          .map((a) => ({ ...a, tipo: sorteio.chance(0.5) ? "secundaria" as const : "principal" as const })),
      })) };
      const escalas = gerar(dados, c.pedido).escalas;
      const tipo = (pessoaId: string, funcaoId: string) => dados.pessoas.find((p) => p.id === pessoaId)?.aptidoes.find((a) => a.funcaoId === funcaoId)?.tipo;

      // O que a conferência aponta, em separado: um excesso a menos não compensa uma regra obrigatória descumprida.
      const problemas = (lista: EscalaGerada[]) => {
        const v = verificar({ ...dados, escalas: [
          ...dados.escalas.filter((e) => !c.pedido.datas.includes(e.data)),
          ...lista.map((e) => ({ id: `g-${e.data}`, data: e.data, situacao: "rascunho" as const, vagas: e.vagas })),
        ] });
        return { violacoes: v.violacoes.length, acima: v.flexibilizacoes.filter((f) => f.codigo === "acima_do_limite").length };
      };
      const antes = problemas(escalas);

      for (const e of escalas) for (const [i, vaga] of e.vagas.entries()) {
        if (!vaga.pessoaId || tipo(vaga.pessoaId, vaga.funcaoId) !== "secundaria") continue;
        secundariasEscaladas++;
        for (const p of dados.pessoas) {
          if (tipo(p.id, vaga.funcaoId) !== "principal" || e.vagas.some((v) => v.pessoaId === p.id)) continue;
          const trocada = escalas.map((x) => (x !== e ? x : { ...x, vagas: x.vagas.map((v, j) => (j === i ? { ...v, pessoaId: p.id } : v)) }));
          const depois = problemas(trocada);
          if (depois.violacoes <= antes.violacoes && depois.acima <= antes.acima) falhas.push(`semente ${semente}, ${e.data}, ${vaga.rotulo}: ${p.nome}`);
        }
      }
    }
    expect(secundariasEscaladas).toBeGreaterThan(300); // o cenário exercita mesmo a regra
    expect(falhas).toEqual([]);
  }, 60_000);
});
