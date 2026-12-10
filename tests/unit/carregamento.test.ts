// Sinais de carregamento (funcionalidade 023): que clique conta como navegação e como a barra muda de fase. Lógica pura, sem navegador.
import { describe, expect, it } from "vitest";
import { ATRASO_DA_BARRA_MS, TETO_DOS_SINAIS_MS, ehNavegacaoInterna, proximaFase, type CliqueNoLink, type Fase } from "@/lib/navegacao/carregamento";

const ORIGEM = "https://app.exemplo.test";
const ATUAL = `${ORIGEM}/inicio`;
const clique = (extra: Partial<CliqueNoLink> = {}): CliqueNoLink => ({ botao: 0, teclaModificadora: false, href: "/estudos", alvo: null, baixar: false, atual: false, ...extra });
const conta = (c: CliqueNoLink, atual = ATUAL) => ehNavegacaoInterna(c, ORIGEM, atual);

describe("o que conta como navegação interna", () => {
  it("link interno comum conta", () => expect(conta(clique())).toBe(true));
  it("link absoluto do mesmo site conta", () => expect(conta(clique({ href: `${ORIGEM}/estudos?x=1` }))).toBe(true));
  it("só a busca, relativa à tela atual, conta", () => expect(conta(clique({ href: "?aba=2" }))).toBe(true));
  it("mudar só a busca conta", () => expect(conta(clique({ href: "/inicio?aba=2" }))).toBe(true));
  it.each([
    ["botão do meio", { botao: 1 }],
    ["tecla modificadora (nova aba)", { teclaModificadora: true }],
    ["target _blank", { alvo: "_blank" }],
    ["download", { baixar: true }],
    ["item já ativo (aria-current)", { atual: true }],
    ["sem href", { href: null }],
    ["site de fora", { href: "https://outro.test/estudos" }],
    ["a mesma tela", { href: "/inicio" }],
    ["âncora na mesma tela", { href: "/inicio#conteudo" }],
    ["âncora sozinha (relativa à tela atual)", { href: "#corrigir-abc" }],
    ["endereço inválido", { href: "http://[" }],
  ] satisfies Array<[string, Partial<CliqueNoLink>]>)("%s não conta", (_, extra) => expect(conta(clique(extra))).toBe(false));
  it("target _self conta", () => expect(conta(clique({ alvo: "_self" }))).toBe(true));
});

describe("fases da barra", () => {
  const seguir = (inicio: Fase, ...passos: Parameters<typeof proximaFase>[1][]) => passos.reduce<Fase>((f, p) => proximaFase(f, p), inicio);

  it("navegação rápida (chega na espera) não mostra nada", () => expect(seguir("parada", "iniciar", "chegou")).toBe("parada"));
  it("navegação lenta avança, completa e volta a parar", () => {
    expect(seguir("parada", "iniciar", "passou-o-atraso")).toBe("avancando");
    expect(seguir("parada", "iniciar", "passou-o-atraso", "chegou")).toBe("completando");
    expect(seguir("parada", "iniciar", "passou-o-atraso", "chegou", "terminou-de-completar")).toBe("parada");
  });
  it("um novo clique reinicia a espera sem passar por parada", () => expect(seguir("avancando", "iniciar")).toBe("espera"));
  it("abandonar com a barra visível completa; sem ela, para", () => {
    expect(proximaFase("avancando", "abandonar")).toBe("completando");
    expect(proximaFase("espera", "abandonar")).toBe("parada");
  });
  it("passos fora de hora não mudam nada", () => {
    expect(proximaFase("parada", "passou-o-atraso")).toBe("parada");
    expect(proximaFase("completando", "passou-o-atraso")).toBe("completando");
  });
  it("o atraso é o da especificação e o teto não fecha conexão lenta comum", () => {
    expect(ATRASO_DA_BARRA_MS).toBe(150);
    expect(TETO_DOS_SINAIS_MS).toBeGreaterThanOrEqual(30_000);
  });
});
