// Cadastro em dois passos (funcionalidade 021, decisão D11). Um só formulário: o passo 1 tem nome, email e senha; o passo 2 ("Sobre
// você") tem sexo, telefone, ministérios e a confirmação de idade. Se o servidor devolver erro, a tela reabre no passo do PRIMEIRO
// campo com erro, para a pessoa ver o que corrigir sem procurar.
import { describe, expect, it } from "vitest";
import { passoDoCampo, passoInicial } from "@/lib/auth/passo-do-cadastro";

describe("passoDoCampo", () => {
  it.each([
    ["nome", 1],
    ["email", 1],
    ["senha", 1],
    ["sexo", 2],
    ["telefone", 2],
    ["telefone_pais", 2],
    ["maioridade", 2],
  ])("%s fica no passo %i", (campo, passo) => {
    expect(passoDoCampo(campo)).toBe(passo);
  });
  it("campo desconhecido fica no passo 1 (o primeiro é o mais seguro para recomeçar)", () => {
    expect(passoDoCampo("qualquer_outro")).toBe(1);
  });
});

describe("passoInicial", () => {
  it("sem erros, começa no passo 1", () => {
    expect(passoInicial(undefined)).toBe(1);
    expect(passoInicial({})).toBe(1);
  });
  it("erro só do passo 2 abre o passo 2", () => {
    expect(passoInicial({ telefone: "Telefone inválido." })).toBe(2);
    expect(passoInicial({ maioridade: "Confirme a idade.", sexo: "Escolha." })).toBe(2);
  });
  it("erro do passo 1, mesmo junto com erro do passo 2, abre o passo 1 (corrige de cima para baixo)", () => {
    expect(passoInicial({ telefone: "x", email: "y" })).toBe(1);
    expect(passoInicial({ maioridade: "x", senha: "y" })).toBe(1);
  });
});
