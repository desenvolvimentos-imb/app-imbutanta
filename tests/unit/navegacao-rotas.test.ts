import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ABAS, DESTINOS, ROTAS } from "@/lib/navegacao/definicao";
import { abasDe, areaDe, casarRota, nomeDaSecao, normalizar, paiDe, trilhaDe } from "@/lib/navegacao/rotas";

// As telas logadas vivem em dois grupos: (app), só para conta aprovada, e (titular), para qualquer pessoa logada ("Meus dados", feature 014).
const RAIZES = ["(app)", "(titular)"].map((g) => path.resolve(__dirname, "../../src/app", g));

// Lista os endereços das páginas reais do grupo (app), trocando pastas `[x]` por padrões, para comparar com o mapa.
function paginasDe(dir: string, prefixo = ""): string[] {
  const achadas: string[] = [];
  for (const nome of readdirSync(dir)) {
    const caminho = path.join(dir, nome);
    if (statSync(caminho).isDirectory()) achadas.push(...paginasDe(caminho, `${prefixo}/${nome}`));
    else if (nome === "page.tsx") achadas.push(prefixo || "/");
  }
  return achadas;
}
const paginasDoDisco = () => RAIZES.flatMap((r) => paginasDe(r));

describe("mapa de rotas", () => {
  it("toda página de src/app/(app) tem uma linha no mapa", () => {
    const padroes = new Set(ROTAS.map((r) => r.padrao));
    const faltando = paginasDoDisco().filter((p) => !padroes.has(p));
    expect(faltando).toEqual([]);
  });
  it("toda linha do mapa corresponde a uma página real", () => {
    const disco = new Set(paginasDoDisco());
    expect(ROTAS.map((r) => r.padrao).filter((p) => !disco.has(p))).toEqual([]);
  });
  it("toda cadeia de pais termina no início, sem ciclo", () => {
    const porPadrao = new Map(ROTAS.map((r) => [r.padrao, r]));
    for (const r of ROTAS) {
      let atual = r;
      let passos = 0;
      while (atual.pai) {
        const proximo = porPadrao.get(atual.pai);
        expect(proximo, `pai de ${atual.padrao}`).toBeDefined();
        atual = proximo!;
        expect(++passos).toBeLessThan(10);
      }
      expect(atual.padrao).toBe("/inicio");
    }
  });
  it("nenhuma tela passa de 2 níveis abaixo da central do Louvor sem voltar (a profundidade máxima do mapa é 3 abaixo do ministério)", () => {
    const filhas = ROTAS.filter((r) => r.pai === "/ministerios/[id]/louvor/regras");
    expect(filhas.length).toBeGreaterThan(0);
    for (const f of filhas) expect(ROTAS.some((r) => r.pai === f.padrao && !r.padrao.includes("historico"))).toBe(false);
  });
  it("as áreas com destino existem e abas só apontam para telas do mapa", () => {
    const ids = new Set(DESTINOS.map((d) => d.id));
    for (const r of ROTAS) if (r.area) expect(ids.has(r.area)).toBe(true);
    const padroes = new Set(ROTAS.map((r) => r.padrao));
    for (const abas of Object.values(ABAS)) for (const a of abas) expect(padroes.has(a.href)).toBe(true);
  });
});

describe("área ativa (inclusive para endereços antigos ou salvos)", () => {
  it("telas profundas ativam a área certa", () => {
    expect(areaDe("/ministerios/abc/louvor/regras/editar/x")).toBe("ministerios");
    expect(areaDe("/ministerios/abc/escalas/def")).toBe("escalas");
    expect(areaDe("/ministerios/abc/disponibilidade")).toBe("escalas");
    expect(areaDe("/estudos/gerenciar/abc/quiz/previa")).toBe("estudos");
    expect(areaDe("/avisos/gerenciar")).toBe("igreja");
    expect(areaDe("/pedidos-de-troca")).toBe("escalas");
  });
  it("fixo vence variável: /ministerios/novo não é /ministerios/[id]", () => {
    expect(casarRota("/ministerios/novo")?.rota.padrao).toBe("/ministerios/novo");
    expect(casarRota("/ministerios/abc")?.rota.padrao).toBe("/ministerios/[id]");
  });
  it("conta, aprovações e usuários não têm destino ativo", () => {
    for (const c of ["/conta", "/aprovacoes", "/usuarios"]) expect(areaDe(c)).toBeNull();
  });
  it("ignora consulta, âncora e barra final", () => {
    expect(normalizar("/estudos/?x=1#a")).toBe("/estudos");
    expect(areaDe("/minhas-escalas?passadas=1")).toBe("escalas");
  });
  it("endereço desconhecido cai na tela mais próxima acima, sem erro", () => {
    expect(areaDe("/estudos/abc/algo-novo/mais")).toBe("estudos");
    expect(areaDe("/nada")).toBeNull();
    expect(trilhaDe("/nada")).toEqual([{ rotulo: "Início", href: "/inicio" }]);
  });
});

describe("voltar, trilha, nome da seção e abas", () => {
  it("voltar leva à tela de nível acima, com o id preenchido", () => {
    expect(paiDe("/ministerios/abc/louvor/regras/nova")).toBe("/ministerios/abc/louvor/regras");
    expect(paiDe("/estudos/abc/quiz")).toBe("/estudos/abc");
    // 028: as duas gestões são irmãs (o seletor Estudos | Trilhas alterna entre elas); ambas voltam para /estudos.
    expect(paiDe("/estudos/gerenciar")).toBe("/estudos");
    expect(paiDe("/estudos/trilhas/gerenciar")).toBe("/estudos");
    expect(paiDe("/inicio")).toBeNull();
    expect(paiDe("/minhas-escalas")).toBe("/inicio");
    expect(paiDe("/avisos/arquivados")).toBe("/avisos");
    expect(paiDe("/estudos/arquivados")).toBe("/estudos");
  });
  it("os endereços dos arquivados continuam no mapa, na mesma área de antes", () => {
    expect(areaDe("/avisos/arquivados")).toBe("igreja");
    expect(areaDe("/estudos/arquivados")).toBe("estudos");
    expect(trilhaDe("/estudos/arquivados").map((p) => p.href)).toEqual(["/inicio", "/estudos", "/estudos/arquivados"]);
  });
  it("trilha vai do início à tela atual", () => {
    expect(trilhaDe("/ministerios/abc/resultado").map((p) => p.rotulo)).toEqual(["Início", "Todos os ministérios", "Ministério", "Resultado do mês"]);
    expect(trilhaDe("/ministerios/abc/resultado").at(-1)?.href).toBe("/ministerios/abc/resultado");
  });
  it("nome da seção: o do destino, ou o da própria tela quando não há destino", () => {
    expect(nomeDaSecao("/ministerios/abc/louvor/gerar")).toBe("Ministérios");
    expect(nomeDaSecao("/conta")).toBe("Conta");
  });
  it("abas só aparecem nas telas que são aba", () => {
    expect(abasDe("/pedidos-de-troca")?.area).toBe("escalas");
    expect(abasDe("/avisos")?.area).toBe("igreja");
    expect(abasDe("/ministerios")?.area).toBe("ministerios");
    // 021: os arquivados deixaram de ser aba; são telas internas, com Voltar para a lista e sem controle segmentado.
    expect(abasDe("/avisos/arquivados")).toBeNull();
    expect(abasDe("/estudos/arquivados")).toBeNull();
    expect(abasDe("/avisos/abc")).toBeNull();
    expect(abasDe("/ministerios/abc/escalas")).toBeNull();
  });
});
