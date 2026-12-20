import { describe, expect, it } from "vitest";
import { criarBancoMemoria } from "./biblia-banco-memoria";
import { lerPessoal, entrarPessoal } from "@/lib/biblia/armazenamento";
import { ColetaNaoLiberada, type EstadoDoAceite } from "@/lib/biblia/configuracao";
import { codigoDoErro, definirMarcacao, definirPosicao, operacoesDoServidor, paraOperacaoRpc, sincronizar, type Rpc } from "@/lib/biblia/sincronizacao";

const ACEITO: EstadoDoAceite = { aceito: true, motivo: "aceito" };
const NAO: EstadoDoAceite = { aceito: false, motivo: "nao_decidido" };
const G1 = "11111111-1111-4111-8111-111111111111";
const G2 = "22222222-2222-4222-8222-222222222222";
const alvo = { versao: "ficticia-a", livro: "livro-x", capitulo: 1, versiculo: 2 };

let n = 0;
const ctxDe = (banco: ReturnType<typeof criarBancoMemoria>, aceite: EstadoDoAceite | null, pessoa: string | null = "p1", geracao = G1) => ({
  banco, pessoa, geracao, aceite, agora: () => 1_000 + n, novoId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`,
});

/** Servidor de mentira: guarda a geração e registra os lotes recebidos. */
function servidor(geracao = G1, opcoes: { erroAplicar?: string; marcacoes?: unknown[] } = {}) {
  const chamadas = { ler: [] as unknown[][], aplicar: [] as unknown[][] };
  const rpc: Rpc = {
    async lerEstado(g, desde, cursor) {
      chamadas.ler.push([g, desde, cursor]);
      if (g !== null && g !== geracao) return { data: { reiniciar: true, geracao, revisao_ate: 0 }, error: null };
      return { data: { reiniciar: false, geracao, revisao_ate: 3, marcacoes: opcoes.marcacoes ?? [], estado: null, proximo_cursor: null }, error: null };
    },
    async aplicarOperacoes(g, ops) {
      chamadas.aplicar.push([g, ops]);
      if (opcoes.erroAplicar) return { data: null, error: { message: opcoes.erroAplicar } };
      return { data: { resultados: (ops as { id: string }[]).map((o) => ({ id: o.id, resultado: "aplicada" })) }, error: null };
    },
  };
  return { rpc, chamadas };
}

describe("ações sem aceite", () => {
  it("lançam ColetaNaoLiberada e não gravam nada no aparelho", async () => {
    const banco = criarBancoMemoria();
    await entrarPessoal(banco, "p1", G1);
    await expect(definirMarcacao(ctxDe(banco, NAO), alvo, true)).rejects.toBeInstanceOf(ColetaNaoLiberada);
    await expect(definirPosicao(ctxDe(banco, null), { versao: "ficticia-a", livro: "livro-x", capitulo: 1 })).rejects.toBeInstanceOf(ColetaNaoLiberada);
    const l = await lerPessoal(banco, "p1", G1);
    expect(l.ok && l.dados.fila).toEqual([]);
  });
});

describe("sincronizar", () => {
  it("sem aceite ou como visitante nem consulta o servidor", async () => {
    const banco = criarBancoMemoria();
    const s = servidor();
    expect(await sincronizar({ banco, rpc: s.rpc, pessoa: "p1", aceite: NAO })).toMatchObject({ ok: false, motivo: "aceite" });
    expect(await sincronizar({ banco, rpc: s.rpc, pessoa: null, aceite: ACEITO })).toMatchObject({ ok: false, motivo: "visitante" });
    expect(s.chamadas.ler).toHaveLength(0);
  });

  it("banco novo adota a geração do servidor, envia a fila e esvazia", async () => {
    const banco = criarBancoMemoria();
    await entrarPessoal(banco, "p1", G1);
    await definirMarcacao(ctxDe(banco, ACEITO), alvo, true);
    await definirPosicao(ctxDe(banco, ACEITO), { versao: "ficticia-a", livro: "livro-x", capitulo: 1 });
    const s = servidor();
    const r = await sincronizar({ banco, rpc: s.rpc, pessoa: "p1", aceite: ACEITO });
    expect(r).toEqual({ ok: true, enviadas: 2, pendentes: 0, reiniciado: false });
    const [g, ops] = s.chamadas.aplicar[0] as [string, Record<string, unknown>[]];
    expect(g).toBe(G1);
    expect(Object.keys(ops[0]).sort()).toEqual(["capitulo", "id", "livro", "marcada", "momento", "sequencia", "tipo", "versao", "versiculo"]);
    expect(typeof ops[0].momento).toBe("string");
    const l = await lerPessoal(banco, "p1", G1);
    expect(l.ok && l.dados.fila).toEqual([]);
    expect(l.ok && l.dados.revisaoServidor).toBe(3);
  });

  it("confere a geração ANTES de enviar: geração trocada descarta a fila velha e nada vai ao servidor", async () => {
    const banco = criarBancoMemoria();
    await entrarPessoal(banco, "p1", G1);
    await definirMarcacao(ctxDe(banco, ACEITO), alvo, true);
    const s = servidor(G2);
    const r = await sincronizar({ banco, rpc: s.rpc, pessoa: "p1", aceite: ACEITO });
    expect(r).toMatchObject({ ok: true, enviadas: 0, pendentes: 0, reiniciado: true });
    expect(s.chamadas.aplicar).toHaveLength(0);
    expect((await lerPessoal(banco, "p1", G2)).ok).toBe(true);
    expect((await lerPessoal(banco, "p1", G1)).ok).toBe(false);
  });

  it("fila nunca passa de uma conta para outra", async () => {
    const banco = criarBancoMemoria();
    await entrarPessoal(banco, "p1", G1);
    await definirMarcacao(ctxDe(banco, ACEITO), alvo, true);
    const s = servidor(G1);
    await sincronizar({ banco, rpc: s.rpc, pessoa: "p2", aceite: ACEITO });
    expect(s.chamadas.aplicar).toHaveLength(0);
    expect(s.chamadas.ler[0][0]).toBeNull();
    const l = await lerPessoal(banco, "p2", G1);
    expect(l.ok && l.dados.fila).toEqual([]);
  });

  it("falha de rede e relogio_invalido preservam a fila e o instante", async () => {
    for (const msg of ["Failed to fetch", "relogio_invalido"]) {
      const banco = criarBancoMemoria();
      await entrarPessoal(banco, "p1", G1);
      await definirMarcacao(ctxDe(banco, ACEITO), alvo, true);
      const antes = await lerPessoal(banco, "p1", G1);
      const r = await sincronizar({ banco, rpc: servidor(G1, { erroAplicar: msg }).rpc, pessoa: "p1", aceite: ACEITO });
      expect(r).toMatchObject({ ok: false, motivo: msg === "relogio_invalido" ? "relogio_invalido" : "rede", pendentes: 1 });
      const depois = await lerPessoal(banco, "p1", G1);
      expect(antes.ok && depois.ok).toBe(true);
      if (antes.ok && depois.ok) expect(depois.dados.fila).toEqual(antes.dados.fila);
    }
  });

  it("geracao_obsoleta no envio descarta a fila e recomeça com a geração nova", async () => {
    const banco = criarBancoMemoria();
    await entrarPessoal(banco, "p1", G1);
    await definirMarcacao(ctxDe(banco, ACEITO), alvo, true);
    let primeira = true;
    const base = servidor(G2);
    const rpc: Rpc = {
      lerEstado: (g, d, c) => (primeira ? Promise.resolve({ data: { reiniciar: false, geracao: G1, revisao_ate: 0, marcacoes: [], estado: null, proximo_cursor: null }, error: null }) : base.rpc.lerEstado(g, d, c)),
      aplicarOperacoes: async () => {
        primeira = false;
        return { data: null, error: { message: "geracao_obsoleta" } };
      },
    };
    const r = await sincronizar({ banco, rpc, pessoa: "p1", aceite: ACEITO });
    expect(r.ok).toBe(true);
    const l = await lerPessoal(banco, "p1", G2);
    expect(l.ok && l.dados.fila).toEqual([]);
  });

  it("marcações do servidor entram no estado local pela mesma ordem de conflito", async () => {
    const banco = criarBancoMemoria();
    const marca = { ...alvo, marcada: true, momento: "2026-12-01T10:00:00.000Z", sequencia: 1, operacao_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" };
    await sincronizar({ banco, rpc: servidor(G1, { marcacoes: [marca] }).rpc, pessoa: "p1", aceite: ACEITO });
    const l = await lerPessoal(banco, "p1", G1);
    expect(l.ok && l.dados.estado.marcacoes.get("ficticia-a|livro-x|1|2")?.marcada).toBe(true);
  });
});

describe("conversões", () => {
  it("codigoDoErro reconhece erros de domínio e trata o resto como rede", () => {
    expect(codigoDoErro({ message: "coleta_nao_liberada" })).toBe("coleta_nao_liberada");
    expect(codigoDoErro({ message: "boom" })).toBe("rede");
    expect(codigoDoErro(null)).toBe("rede");
  });
  it("paraOperacaoRpc usa as chaves fechadas de cada tipo", () => {
    const base = { id: "i", momento: 0, sequencia: 1, versao: "v" };
    expect(Object.keys(paraOperacaoRpc({ ...base, tipo: "definir_preferencia" })).sort()).toEqual(["id", "momento", "sequencia", "tipo", "versao"]);
    expect(Object.keys(paraOperacaoRpc({ ...base, tipo: "definir_posicao", livro: "l", capitulo: 1 })).sort()).toEqual(["capitulo", "id", "livro", "momento", "sequencia", "tipo", "versao"]);
  });
  it("operacoesDoServidor monta preferência e posição com o relógio do servidor", () => {
    const ops = operacoesDoServidor([], {
      versao_padrao: "v1",
      preferencia: { momento: "2026-12-01T10:00:00.000Z", sequencia: 2, operacao_id: "p" },
      posicao: { versao: "v1", livro: "l", capitulo: 3, momento: "2026-12-01T10:00:01.000Z", sequencia: 3, operacao_id: "q" },
    });
    expect(ops.map((o) => o.tipo)).toEqual(["definir_preferencia", "definir_posicao"]);
  });
});
