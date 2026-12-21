import { describe, expect, it } from "vitest";
import { criarBancoMemoria } from "./biblia-banco-memoria";
import { entrarPessoal, guardarCapitulo, lerCapituloGuardado, listarCapitulosGuardados, MAX_CAPITULOS_GUARDADOS, trocarGeracao } from "@/lib/biblia/armazenamento";
import { guardarCapituloLido, type Ambiente } from "@/lib/biblia/acoes-pessoais";
import { NAO_ACEITOU } from "@/lib/biblia/configuracao";

// Offline PRIVADO (030, T044): só capítulos já lidos, do aparelho, apagados com a conta. Dados fictícios.
const G1 = "11111111-1111-4111-8111-111111111111";
const G2 = "22222222-2222-4222-8222-222222222222";
const unidades = [{ numero: 1, texto: "Texto fictício um." }, { numero: 2, segmento: "a", texto: "Texto fictício dois." }];
const cap = (capitulo: number) => ({ versao: "ficticia-a", livro: "livro-x", capitulo, unidades });

describe("capítulos guardados no aparelho", () => {
  it("guarda e lê de volta; sem dono (aparelho nunca entrou) nada é guardado", async () => {
    const banco = criarBancoMemoria();
    expect(await guardarCapitulo(banco, "p1", G1, cap(1), 1)).toMatchObject({ ok: false, erro: "dono_divergente" });
    await entrarPessoal(banco, "p1", G1);
    expect(await guardarCapitulo(banco, "p1", G1, cap(1), 1)).toEqual({ ok: true });
    expect(await lerCapituloGuardado(banco, "ficticia-a", "livro-x", 1)).toMatchObject({ capitulo: 1, unidades });
    expect(await lerCapituloGuardado(banco, "ficticia-a", "livro-x", 2)).toBeNull(); // não lido: não existe
    expect(await guardarCapitulo(banco, null, G1, cap(1), 1)).toMatchObject({ ok: false, erro: "visitante" });
  });

  it("não há como guardar para outra pessoa ou geração", async () => {
    const banco = criarBancoMemoria();
    await entrarPessoal(banco, "p1", G1);
    expect(await guardarCapitulo(banco, "p2", G1, cap(1), 1)).toMatchObject({ ok: false });
    expect(await guardarCapitulo(banco, "p1", G2, cap(1), 1)).toMatchObject({ ok: false });
    expect(await listarCapitulosGuardados(banco)).toEqual([]);
  });

  it("lista do mais recente ao mais antigo e mantém no máximo o limite, tirando o mais antigo", async () => {
    const banco = criarBancoMemoria();
    await entrarPessoal(banco, "p1", G1);
    for (let i = 1; i <= MAX_CAPITULOS_GUARDADOS + 3; i += 1) await guardarCapitulo(banco, "p1", G1, cap(i), i);
    const lista = await listarCapitulosGuardados(banco);
    expect(lista).toHaveLength(MAX_CAPITULOS_GUARDADOS);
    expect(lista[0].capitulo).toBe(MAX_CAPITULOS_GUARDADOS + 3);
    expect(await lerCapituloGuardado(banco, "ficticia-a", "livro-x", 1)).toBeNull(); // o mais antigo saiu
    expect(lista.every((c) => !("unidades" in c))).toBe(true); // a lista não carrega o texto
  });

  it("outra pessoa entrando no aparelho ou a geração mudando apaga os capítulos", async () => {
    const banco = criarBancoMemoria();
    await entrarPessoal(banco, "p1", G1);
    await guardarCapitulo(banco, "p1", G1, cap(1), 1);
    await trocarGeracao(banco, "p1", G2);
    expect(await listarCapitulosGuardados(banco)).toEqual([]);
    await guardarCapitulo(banco, "p1", G2, cap(2), 2);
    await entrarPessoal(banco, "p2", G1);
    expect(await listarCapitulosGuardados(banco)).toEqual([]);
  });
});

describe("guardar o capítulo lido (ação)", () => {
  const ambiente = (aceite?: Ambiente["aceite"]): Ambiente => ({
    banco: criarBancoMemoria(),
    rpc: { lerEstado: async () => ({ data: null, error: null }), aplicarOperacoes: async () => ({ data: null, error: null }) },
    pessoa: "p1",
    agora: () => 5,
    novoId: () => "00000000-0000-4000-8000-000000000001",
    aceite,
  });

  it("sem aceite nada é guardado (o histórico do que se lê é dado sensível)", async () => {
    const a = ambiente(NAO_ACEITOU);
    await entrarPessoal(a.banco, "p1", G1);
    expect(await guardarCapituloLido(a, { versao: "ficticia-a", livro: "livro-x", capitulo: 1 }, unidades)).toEqual({ ok: false, motivo: "aceite" });
    expect(await listarCapitulosGuardados(a.banco)).toEqual([]);
  });

  it("com aceite e aparelho conhecido, guarda", async () => {
    const a = ambiente();
    await entrarPessoal(a.banco, "p1", G1);
    expect(await guardarCapituloLido(a, { versao: "ficticia-a", livro: "livro-x", capitulo: 1 }, unidades)).toEqual({ ok: true });
    expect(await listarCapitulosGuardados(a.banco)).toHaveLength(1);
  });

  it("aparelho ainda desconhecido (nunca sincronizou): não grava às cegas", async () => {
    const a = ambiente();
    expect(await guardarCapituloLido(a, { versao: "ficticia-a", livro: "livro-x", capitulo: 1 }, unidades)).toEqual({ ok: false, motivo: "armazenamento" });
  });
});
