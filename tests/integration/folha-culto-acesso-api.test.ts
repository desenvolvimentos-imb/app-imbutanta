import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { idFolha, limparMatrizFolha, prepararMatrizFolha } from "../e2e/apoio/folha-culto";

import { entrarNaFolha, type clienteFolha } from "./apoio-folha-culto";

const X = idFolha(51);
const Y = idFolha(52);
const escalaA = idFolha(61);
const ministerioA = idFolha(21);
const ministerioB = idFolha(22);
const inexistente = idFolha(999);
const perfis = Array.from({ length: 15 }, (_, indice) => indice);
const clientes = new Map<number, ReturnType<typeof clienteFolha>>();

function cliente(pessoa: number) {
  const resultado = clientes.get(pessoa);
  if (!resultado) throw new Error(`Perfil de teste não preparado: ${pessoa}`);
  return resultado;
}

function chaves(valor: unknown): string[] {
  if (Array.isArray(valor)) return valor.flatMap(chaves);
  if (!valor || typeof valor !== "object") return [];
  return Object.entries(valor).flatMap(([chave, dado]) => [chave, ...chaves(dado)]);
}

describe("Folha do culto pela API local", () => {
  beforeAll(async () => {
    prepararMatrizFolha();
    for (const pessoa of perfis) clientes.set(pessoa, await entrarNaFolha(pessoa));
  });
  afterAll(limparMatrizFolha);

  it.each(perfis)("consulta do culto X pelo perfil %i", async (pessoa) => {
    const { data, error } = await cliente(pessoa).rpc("ler_folha_culto", { p_ocorrencia: X });
    if (pessoa === 0) {
      expect(error?.code).toBe("42501");
      return;
    }
    expect(error).toBeNull();
    if (![1, 2, 6, 7, 9].includes(pessoa)) {
      expect(data).toBeNull();
      expect((await cliente(pessoa).rpc("ler_folha_culto", { p_ocorrencia: inexistente })).data).toBeNull();
      return;
    }
    expect(data).toMatchObject({ papel: pessoa === 9 ? "administrador" : "escalada", culto: { ocorrencia_id: X } });
    expect(data.escalas.map((escala: { id: string }) => escala.id)).toEqual([escalaA, idFolha(62)]);
    for (const chave of ["resposta", "motivo", "telefone", "sexo", "email", "criado_por", "descricao", "link"]) {
      expect(chaves(data)).not.toContain(chave);
    }
    for (const escala of data.escalas) expect(escala).not.toHaveProperty("observacao");
    if (pessoa !== 9) expect(data.edicao).toBeNull();
  });

  it("separa culto restrito, passado, cancelado, sem vagas, reunião e outro domingo", async () => {
    for (const [pessoa, ocorrencia, permitido] of [
      [1, idFolha(53), true], [4, idFolha(53), false], [2, idFolha(54), true],
      [9, idFolha(55), true], [9, idFolha(57), true], [9, idFolha(56), false],
      [3, Y, true], [1, Y, false],
    ] as const) {
      const { data, error } = await cliente(pessoa).rpc("ler_folha_culto", { p_ocorrencia: ocorrencia });
      expect(error).toBeNull();
      expect(Boolean(data)).toBe(permitido);
    }
  });

  it.each(perfis.filter((pessoa) => pessoa !== 9))("nega operações na ordem ao perfil %i", async (pessoa) => {
    const operacoes = [
      ["salvar_ordem_culto", { p_ocorrencia: X, p_versao: 0, p_momentos: [] }],
      ["publicar_ordem_culto", { p_ocorrencia: X, p_versao: 0, p_publicar: true }],
      ["publicar_ordem_culto", { p_ocorrencia: X, p_versao: 0, p_publicar: false }],
      ["copiar_ordem_culto", { p_destino: Y, p_origem: X, p_versao_destino: 0, p_substituir: false }],
    ] as const;
    for (const [rpc, args] of operacoes) {
      const { error } = await cliente(pessoa).rpc(rpc, args);
      if (pessoa === 0) expect(error?.code).toBe("42501");
      else expect(error?.message).toBe("sem_permissao");
    }
  });

  it("administrador salva, publica, despublica e copia", async () => {
    const admin = cliente(9);
    expect(await admin.rpc("salvar_ordem_culto", { p_ocorrencia: X, p_versao: 0, p_momentos: [{ titulo: "Leitura" }] }))
      .toMatchObject({ data: 1, error: null });
    expect(await admin.rpc("publicar_ordem_culto", { p_ocorrencia: X, p_versao: 1, p_publicar: true }))
      .toMatchObject({ data: 2, error: null });
    expect(await admin.rpc("publicar_ordem_culto", { p_ocorrencia: X, p_versao: 2, p_publicar: false }))
      .toMatchObject({ data: 3, error: null });
    expect(await admin.rpc("copiar_ordem_culto", { p_destino: Y, p_origem: X, p_versao_destino: 0, p_substituir: false }))
      .toMatchObject({ data: 1, error: null });
  });

  it.each(perfis.filter((pessoa) => ![9, 10].includes(pessoa)))("não liga nem desliga a escala de A pelo perfil %i", async (pessoa) => {
    for (const culto of [X, Y, null]) {
      const { error } = await cliente(pessoa).rpc("ligar_escala_culto", { p_escala: escalaA, p_ocorrencia: culto });
      if (pessoa === 0) expect(error?.code).toBe("42501");
      else expect(error?.message).toBe("sem_permissao");
    }
  });

  it("o gestor do ministério troca e desliga a escala e o administrador religa", async () => {
    for (const [pessoa, culto] of [[10, Y], [10, null], [9, X]] as const) {
      expect(await cliente(pessoa).rpc("ligar_escala_culto", { p_escala: escalaA, p_ocorrencia: culto }))
        .toMatchObject({ data: { culto_ocorrencia_id: culto }, error: null });
    }
    expect((await cliente(10).rpc("ligar_escala_culto", { p_escala: idFolha(62), p_ocorrencia: Y })).error?.message).toBe("sem_permissao");
  });

  it.each(perfis)("funções de leitura auxiliares pelo perfil %i", async (pessoa) => {
    const c = cliente(pessoa);
    const opcoesA = await c.rpc("listar_cultos_para_escala", { p_ministerio: ministerioA });
    const opcoesB = await c.rpc("listar_cultos_para_escala", { p_ministerio: ministerioB });
    const divergencias = await c.rpc("divergencias_do_ministerio", { p_ministerio: ministerioA });
    const ordens = await c.rpc("listar_ordens_para_copiar");
    const minhas = await c.rpc("cultos_das_minhas_escalas");
    const culto = await c.rpc("culto_da_escala", { p_escala: escalaA });
    if (pessoa === 0) {
      for (const r of [opcoesA, opcoesB, divergencias, ordens, minhas, culto]) expect(r.error?.code).toBe("42501");
      return;
    }
    for (const r of [opcoesA, opcoesB, divergencias, ordens, minhas, culto]) expect(r.error).toBeNull();
    expect(opcoesA.data.length > 0).toBe([9, 10].includes(pessoa));
    expect(opcoesB.data.length > 0).toBe([9, 11].includes(pessoa));
    expect(divergencias.data).toEqual([]);
    expect(ordens.data.length > 0).toBe(pessoa === 9);
    expect(minhas.data.map((linha: { escala_id: string }) => linha.escala_id).sort()).toEqual(
      ({ 1: [61, 66], 2: [62, 67], 3: [65], 6: [61], 7: [61, 62] } as Record<number, number[]>)[pessoa]?.map(idFolha) ?? [],
    );
    expect(Boolean(culto.data)).toBe([1, 3, 5, 6, 7, 8, 9, 10].includes(pessoa));
    expect(await c.rpc("culto_da_escala", { p_escala: inexistente })).toMatchObject({ data: null, error: null });
  });

  it("divergência positiva só chega ao gestor do ministério correspondente", async () => {
    expect((await cliente(10).rpc("ligar_escala_culto", { p_escala: escalaA, p_ocorrencia: Y })).error).toBeNull();
    for (const pessoa of [1, 4, 9, 10, 11, 12]) {
      const { data, error } = await cliente(pessoa).rpc("divergencias_do_ministerio", { p_ministerio: ministerioA });
      expect(error).toBeNull();
      expect(data).toEqual([9, 10].includes(pessoa)
        ? [{ escala_id: escalaA, ocorrencia_id: Y, culto_cancelado: false, divergente: true }]
        : []);
    }
  });

  it.each([0, 1, 9])("veta tabelas e função interna mesmo ao perfil %i", async (pessoa) => {
    const c = cliente(pessoa);
    for (const tabela of ["ordens_culto", "momentos_culto"]) {
      for (const resposta of [
        c.from(tabela).select("*"),
        c.from(tabela).insert({ ocorrencia_id: X }),
        c.from(tabela).update({ ocorrencia_id: Y }).eq("ocorrencia_id", X),
        c.from(tabela).delete().eq("ocorrencia_id", X),
      ]) expect((await resposta).error?.code).toBe("42501");
    }
    expect((await c.rpc("eh_culto", { p_ocorrencia: X })).error?.code).toBe("42501");
  });
  it("o acesso acompanha publicação, cancelamento e a última vaga, inclusive no passado", async () => {
    const liderA = cliente(10);
    const liderB = cliente(11);
    const cultoPassado = idFolha(54);
    const ler = (pessoa: number, ocorrencia: string) => cliente(pessoa).rpc("ler_folha_culto", { p_ocorrencia: ocorrencia });
    const tirarVaga = async (lider: typeof liderA, vaga: number) => {
      expect((await lider.rpc("remover_vaga", { p_vaga: idFolha(vaga) })).error).toBeNull();
    };

    expect(await ler(5, X)).toMatchObject({ error: null, data: null });
    expect((await liderA.rpc("publicar_escala", { p_escala: idFolha(63) })).error).toBeNull();
    expect(await ler(5, X)).toMatchObject({ error: null, data: { papel: "escalada" } });
    expect((await liderA.rpc("cancelar_escala", { p_escala: idFolha(63) })).error).toBeNull();
    expect(await ler(5, X)).toMatchObject({ error: null, data: null });

    await tirarVaga(liderA, 77);
    expect(await ler(7, X)).toMatchObject({ error: null, data: { papel: "escalada" } });
    await tirarVaga(liderB, 78);
    expect(await ler(7, X)).toMatchObject({ error: null, data: null });

    expect(await ler(2, cultoPassado)).toMatchObject({ error: null, data: { papel: "escalada" } });
    expect((await cliente(9).rpc("desativar_ministerio", { p_id: ministerioB })).error).toBeNull();
    expect(await ler(2, X)).toMatchObject({ error: null, data: null });
    expect(await ler(2, cultoPassado)).toMatchObject({ error: null, data: { papel: "escalada" } });
  });

});
