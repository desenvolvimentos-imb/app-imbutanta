// Auditoria (009): comparação "antes × depois". A regra mais importante: NÃO comparar medições feitas
// com perfis diferentes (rede, CPU, dispositivo, massa de dados), porque o resultado seria enganoso.
// Todos os valores abaixo são fictícios.
import { describe, expect, it } from "vitest";
import { comparar, ErroPerfisDiferentes, tabelaDaBase, tabelaMarkdown } from "../../../scripts/auditoria/lib/comparacao";
import { criarPerfil, diferencasDePerfil, perfisIguais, type Perfil } from "../../../scripts/auditoria/lib/perfil";
import {
  lerArquivoMedicoes,
  medicaoDeRepeticoes,
  medicaoExata,
  mesclarMedicoes,
  textoDoArquivo,
  type Medicao,
} from "../../../scripts/auditoria/lib/medicao";

const base: Perfil = criarPerfil({
  node: "22.1.0",
  next: "16.4.6",
  playwright: "1.65.1",
  supabaseCli: "3.2.0",
  massa: { pessoas: 200, ministerios: 8, escalas: 220, informativos: 100 },
  data: "2026-12-04",
});

const medicao = (id: string, valor: number, extras: Partial<Medicao> = {}): Medicao => ({
  id,
  area: "desempenho",
  unidade: "ms",
  ambiente: "local-producao",
  valor,
  faixa: { min: valor - 50, max: valor + 50 },
  repeticoes: 5,
  exata: false,
  ...extras,
});

describe("criarPerfil", () => {
  it("usa o perfil fixado no contrato: Pixel 7, 1600/750 kbps, 150 ms, CPU 4×, 5 repetições", () => {
    expect(base.dispositivo).toBe("Pixel 7");
    expect(base.rede).toEqual({ descidaKbps: 1600, subidaKbps: 750, latenciaMs: 150 });
    expect(base.cpu).toBe(4);
    expect(base.repeticoes).toBe(5);
  });
});

describe("perfisIguais / diferencasDePerfil", () => {
  it("perfis idênticos são iguais e não têm diferença nenhuma", () => {
    expect(perfisIguais(base, structuredClone(base))).toBe(true);
    expect(diferencasDePerfil(base, structuredClone(base))).toEqual({ bloqueantes: [], alertas: [] });
  });

  it.each([
    ["dispositivo", (p: Perfil) => ({ ...p, dispositivo: "iPhone 14" })],
    ["rede.descidaKbps", (p: Perfil) => ({ ...p, rede: { ...p.rede, descidaKbps: 9000 } })],
    ["rede.latenciaMs", (p: Perfil) => ({ ...p, rede: { ...p.rede, latenciaMs: 40 } })],
    ["cpu", (p: Perfil) => ({ ...p, cpu: 1 })],
    ["massa.pessoas", (p: Perfil) => ({ ...p, massa: { ...p.massa, pessoas: 20 } })],
    ["massa.informativos", (p: Perfil) => ({ ...p, massa: { ...p.massa, informativos: 5 } })],
  ])("diferença em %s é bloqueante", (campo, alterar) => {
    const outro = alterar(base);
    expect(perfisIguais(base, outro)).toBe(false);
    expect(diferencasDePerfil(base, outro).bloqueantes.join(" ")).toContain(campo);
  });

  it("versões e data diferentes viram AVISO (o relatório registra e decide), não bloqueiam", () => {
    const outro: Perfil = { ...base, next: "16.5.0", playwright: "1.70.0", data: "2027-01-10" };
    const { bloqueantes, alertas } = diferencasDePerfil(base, outro);
    expect(bloqueantes).toEqual([]);
    expect(alertas.join(" ")).toContain("next");
    expect(alertas.join(" ")).toContain("playwright");
    expect(perfisIguais(base, outro)).toBe(true);
  });
});

describe("comparar", () => {
  it("recusa dois arquivos de perfis diferentes, dizendo o que difere", () => {
    const antes = { perfil: base, medicoes: [medicao("tela.inicio.quente.lcp", 2000)] };
    const depois = { perfil: { ...base, cpu: 1 }, medicoes: [medicao("tela.inicio.quente.lcp", 1000)] };
    expect(() => comparar(antes, depois)).toThrow(ErroPerfisDiferentes);
    try {
      comparar(antes, depois);
    } catch (e) {
      expect((e as ErroPerfisDiferentes).diferencas.join(" ")).toContain("cpu");
    }
  });

  it("aceita versões diferentes e devolve os avisos junto com a tabela", () => {
    const antes = { perfil: base, medicoes: [medicao("a", 100)] };
    const depois = { perfil: { ...base, next: "16.5.0" }, medicoes: [medicao("a", 100)] };
    const { alertas } = comparar(antes, depois);
    expect(alertas.join(" ")).toContain("next");
  });

  it("dá o veredito de cada medição pelas faixas", () => {
    const antes = {
      perfil: base,
      medicoes: [medicao("melhora", 2000), medicao("ruido", 1000), medicao("piora", 500)],
    };
    const depois = {
      perfil: base,
      medicoes: [medicao("melhora", 1000), medicao("ruido", 990), medicao("piora", 900)],
    };
    const { linhas } = comparar(antes, depois);
    expect(linhas.map((l) => [l.id, l.veredito])).toEqual([
      ["melhora", "melhorou"],
      ["ruido", "sem ganho medido"],
      ["piora", "piorou"],
    ]);
  });

  it("id que existe só na linha de base vira 'não repetida', com o motivo", () => {
    const antes = { perfil: base, medicoes: [medicao("so-antes", 100), medicao("comum", 100)] };
    const depois = { perfil: base, medicoes: [medicao("comum", 100)] };
    const linha = comparar(antes, depois).linhas.find((l) => l.id === "so-antes");
    expect(linha?.veredito).toBe("não repetida");
    expect(linha?.motivo).toMatch(/só existe na linha de base/);
    expect(linha?.depois).toBeUndefined();
  });

  it("id que existe só na medição final também vira 'não repetida', com o motivo", () => {
    const antes = { perfil: base, medicoes: [medicao("comum", 100)] };
    const depois = { perfil: base, medicoes: [medicao("comum", 100), medicao("so-depois", 100)] };
    const linha = comparar(antes, depois).linhas.find((l) => l.id === "so-depois");
    expect(linha?.veredito).toBe("não repetida");
    expect(linha?.motivo).toMatch(/só existe na medição final/);
    expect(linha?.antes).toBeUndefined();
  });

  it("compara contagens exatas sem faixa", () => {
    const exata = (valor: number) => medicao("chamadas", valor, { faixa: undefined, repeticoes: 1, exata: true, unidade: "chamadas" });
    const { linhas } = comparar({ perfil: base, medicoes: [exata(8)] }, { perfil: base, medicoes: [exata(3)] });
    expect(linhas[0].veredito).toBe("melhorou");
    expect(linhas[0].variacaoPercentual).toBe(-62.5);
  });
});

describe("tabelaMarkdown", () => {
  it("gera cabeçalho e uma linha por medição, com antes, depois, faixa e veredito", () => {
    const { linhas } = comparar(
      { perfil: base, medicoes: [medicao("tela.publica.quente.lcp", 1000)] },
      { perfil: base, medicoes: [medicao("tela.publica.quente.lcp", 400)] },
    );
    const tabela = tabelaMarkdown(linhas).split("\n");
    expect(tabela[0]).toBe("| Medição | Unidade | Antes | Depois | Variação | Veredito |");
    expect(tabela[1]).toMatch(/^\|[-| ]+\|$/);
    expect(tabela[2]).toContain("tela.publica.quente.lcp");
    expect(tabela[2]).toContain("1000 (950–1050)");
    expect(tabela[2]).toContain("400 (350–450)");
    expect(tabela[2]).toContain("-60%");
    expect(tabela[2]).toContain("melhorou");
  });

  it("mostra '—' do lado que não existe e o motivo da 'não repetida'", () => {
    const { linhas } = comparar(
      { perfil: base, medicoes: [medicao("so-antes", 100)] },
      { perfil: base, medicoes: [] },
    );
    const linha = tabelaMarkdown(linhas).split("\n")[2];
    expect(linha).toContain("100 (50–150)");
    expect(linha).toContain("—");
    expect(linha).toContain("não repetida");
    expect(linha).toContain("só existe na linha de base");
  });

  it("sem nenhuma medição diz isso, em vez de devolver uma tabela vazia", () => {
    expect(tabelaMarkdown([])).toMatch(/nenhuma medição/i);
  });
});

describe("tabelaDaBase", () => {
  const medicoes = [
    medicao("tela.publica.quente.lcp", 1000),
    medicao("tela.publica.quente.chamadas.total", 3, { faixa: undefined, repeticoes: 1, exata: true, unidade: "chamadas" }),
    medicao("banco.publica.lista.tempo", 2, { nota: "amostra | pequena" }),
  ];

  it("mostra valor com faixa, só o valor nas contagens exatas, o número de repetições e a nota", () => {
    const linhas = tabelaDaBase(medicoes).split("\n");
    expect(linhas[0]).toBe("| Medição | Unidade | Valor (faixa) | n | Nota |");
    expect(linhas[2]).toBe("| tela.publica.quente.lcp | ms | 1000 (950–1050) | 5 |  |");
    expect(linhas[3]).toBe("| tela.publica.quente.chamadas.total | chamadas | 3 | 1 |  |");
    expect(linhas[4]).toContain("amostra \\| pequena"); // o `|` da nota não quebra a tabela
  });

  it("filtra pelo começo do identificador", () => {
    const linhas = tabelaDaBase(medicoes, ["tela."]).split("\n");
    expect(linhas).toHaveLength(4);
    expect(linhas.every((l) => !l.includes("banco."))).toBe(true);
  });

  it("sem medição que combine diz isso, em vez de devolver uma tabela vazia", () => {
    expect(tabelaDaBase(medicoes, ["ci."])).toMatch(/nenhuma medição/i);
  });
});

describe("medicaoDeRepeticoes e medicaoExata", () => {
  const baseDaMedicao = { id: "tela.inicio.quente.lcp", area: "desempenho", unidade: "ms", ambiente: "local-producao" };

  it("resume as repetições em mediana e faixa", () => {
    const m = medicaoDeRepeticoes(baseDaMedicao, [100, 120, 110, 130, 90]);
    expect(m).toMatchObject({ valor: 110, faixa: { min: 90, max: 130 }, repeticoes: 5, exata: false });
  });

  it("recusa menos de 5 repetições (tempo sem faixa engana)", () => {
    expect(() => medicaoDeRepeticoes(baseDaMedicao, [100, 120])).toThrow(/pelo menos 5/);
  });

  it("contagem exata aceita uma leitura e não tem faixa", () => {
    const m = medicaoExata({ ...baseDaMedicao, unidade: "chamadas" }, 7);
    expect(m).toMatchObject({ valor: 7, repeticoes: 1, exata: true });
    expect(m.faixa).toBeUndefined();
  });
});

describe("mesclarMedicoes: cada instrumento grava só o que mediu, sem apagar o do outro", () => {
  it("substitui o mesmo id e mantém os demais", () => {
    const existentes = [medicao("a", 1), medicao("b", 2)];
    const resultado = mesclarMedicoes(existentes, [medicao("b", 20), medicao("c", 3)]);
    expect(resultado.map((m) => [m.id, m.valor])).toEqual([["a", 1], ["b", 20], ["c", 3]]);
  });
});

describe("lerArquivoMedicoes", () => {
  it("lê o que foi gravado por textoDoArquivo", () => {
    const arquivo = { perfil: base, medicoes: [medicao("a", 1)] };
    expect(lerArquivoMedicoes(textoDoArquivo(arquivo))).toEqual(arquivo);
  });

  it("recusa arquivo sem perfil ou sem medições", () => {
    expect(() => lerArquivoMedicoes("{}")).toThrow(/inválido/);
    expect(() => lerArquivoMedicoes(JSON.stringify({ perfil: base }))).toThrow(/inválido/);
  });

  it("recusa id repetido (a comparação por id ficaria ambígua)", () => {
    const texto = JSON.stringify({ perfil: base, medicoes: [medicao("a", 1), medicao("a", 2)] });
    expect(() => lerArquivoMedicoes(texto)).toThrow(/repetida/);
  });

  it("recusa medição com valor que não é número", () => {
    const texto = JSON.stringify({ perfil: base, medicoes: [{ id: "a", valor: "10" }] });
    expect(() => lerArquivoMedicoes(texto)).toThrow(/inválida/);
  });
});

describe("comparar: unidade", () => {
  it("recusa o mesmo id com unidades diferentes (ms × s daria um veredito absurdo)", () => {
    const antes = { perfil: base, medicoes: [medicao("a", 100, { unidade: "ms" })] };
    const depois = { perfil: base, medicoes: [medicao("a", 100, { unidade: "s" })] };
    expect(() => comparar(antes, depois)).toThrow(/unidade/);
  });
});
