// SINCRONIZAÇÃO PESSOAL (feature 030, T022/T066): orquestra aparelho (armazenamento.ts) e servidor (RPCs `biblia_ler_estado` e
// `biblia_aplicar_operacoes`, T010). Contrato: contracts/banco-e-sincronizacao.md ("Protocolo cliente" e "Erros de domínio").
// Não conhece React, rede nem Supabase: recebe um `Rpc` e um `Banco`, por isso é testada com um banco em memória.
//
// GUARDA DE ACEITE: toda ação que grava (marcar, posição, preferência) e toda sincronização passam por `exigirAceite`/`podePersistir`
// ANTES de tocar no aparelho ou na rede. Sem aceite ativo nada é gravado, nem localmente (consentimento específico, B-02).
import { ColetaNaoLiberada, podePersistir, type EstadoDoAceite } from "./configuracao";
import { LOTE_MAXIMO, type Operacao, type Resultado } from "./fila";
import { entrarPessoal, lerDonoPessoal, lerPessoal, mesclarDoServidor, registrarAcao, removerDaFila, trocarGeracao, type Banco, type ErroPessoal } from "./armazenamento";

// ─── Tipos ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type RespostaRpc = { data: unknown; error: { message?: string } | null };
export type Rpc = {
  lerEstado(geracao: string | null, desde: number, cursor: unknown): Promise<RespostaRpc>;
  aplicarOperacoes(geracao: string, operacoes: unknown[]): Promise<RespostaRpc>;
};

export type CodigoDeErro =
  | "nao_autenticado"
  | "coleta_nao_liberada"
  | "geracao_obsoleta"
  | "referencia_invalida"
  | "versao_indisponivel"
  | "relogio_invalido"
  | "lote_invalido"
  | "cursor_invalido"
  | "rede";

const CODIGOS: readonly CodigoDeErro[] = ["nao_autenticado", "coleta_nao_liberada", "geracao_obsoleta", "referencia_invalida", "versao_indisponivel", "relogio_invalido", "lote_invalido", "cursor_invalido"];

/** O servidor sinaliza o erro de domínio na mensagem; qualquer outra coisa (rede, 5xx) é "rede" e preserva a fila. */
export function codigoDoErro(error: { message?: string } | null | undefined): CodigoDeErro {
  const m = error?.message ?? "";
  return CODIGOS.find((c) => m.includes(c)) ?? "rede";
}

export type ResultadoDaSincronizacao =
  | { ok: true; enviadas: number; pendentes: number; reiniciado: boolean }
  | { ok: false; motivo: CodigoDeErro | "visitante" | "armazenamento" | "aceite"; pendentes: number };

// ─── Conversões ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const iso = (ms: number) => new Date(ms).toISOString();

/** Forma exata que `biblia_aplicar_operacoes` aceita (chaves fechadas por tipo; instante em ISO). */
export function paraOperacaoRpc(o: Operacao): Record<string, unknown> {
  const base = { id: o.id, tipo: o.tipo, momento: iso(o.momento), sequencia: o.sequencia, versao: o.versao };
  if (o.tipo === "definir_marcacao") return { ...base, livro: o.livro, capitulo: o.capitulo, versiculo: o.versiculo, marcada: o.marcada };
  if (o.tipo === "definir_posicao") return { ...base, livro: o.livro, capitulo: o.capitulo };
  return base;
}

type MarcaDoServidor = { versao: string; livro: string; capitulo: number; versiculo: number; marcada: boolean; momento: string; sequencia: number; operacao_id: string };
type EstadoDoServidor = {
  versao_padrao: string | null;
  preferencia: { momento: string; sequencia: number; operacao_id: string } | null;
  posicao: { versao: string; livro: string; capitulo: number; momento: string; sequencia: number; operacao_id: string } | null;
} | null;

/** Traduz o que o servidor devolve em operações para a mesma ordem de conflito (mesmo id/relogio, sem criar fila). */
export function operacoesDoServidor(marcacoes: readonly MarcaDoServidor[], estado: EstadoDoServidor): Operacao[] {
  const ops: Operacao[] = marcacoes.map((m) => ({
    id: m.operacao_id,
    tipo: "definir_marcacao",
    momento: Date.parse(m.momento),
    sequencia: m.sequencia,
    versao: m.versao,
    livro: m.livro,
    capitulo: m.capitulo,
    versiculo: m.versiculo,
    marcada: m.marcada,
  }));
  if (estado?.versao_padrao && estado.preferencia) {
    ops.push({ id: estado.preferencia.operacao_id, tipo: "definir_preferencia", momento: Date.parse(estado.preferencia.momento), sequencia: estado.preferencia.sequencia, versao: estado.versao_padrao });
  }
  if (estado?.posicao) {
    const p = estado.posicao;
    ops.push({ id: p.operacao_id, tipo: "definir_posicao", momento: Date.parse(p.momento), sequencia: p.sequencia, versao: p.versao, livro: p.livro, capitulo: p.capitulo });
  }
  return ops;
}

// ─── Ações do usuário ────────────────────────────────────────────────────────────────────────────────────────────────────

export type ContextoDeAcao = {
  banco: Banco;
  /** Pessoa logada; nulo = visitante (nunca grava). */
  pessoa: string | null;
  geracao: string;
  aceite: EstadoDoAceite | null | undefined;
  /** Instante da ação (relógio calibrado, monotônico). */
  agora: () => number;
  novoId: () => string;
};

type NovaAcao =
  | { tipo: "definir_marcacao"; versao: string; livro: string; capitulo: number; versiculo: number; marcada: boolean }
  | { tipo: "definir_posicao"; versao: string; livro: string; capitulo: number }
  | { tipo: "definir_preferencia"; versao: string };

/**
 * Guarda o efeito local e põe a operação na fila (mesma transação). Sem aceite ativo NÃO toca no aparelho: lança `ColetaNaoLiberada`
 * antes de qualquer escrita. A `operacao` devolvida mantém id e instante entre tentativas de envio (nunca "toggle").
 */
export async function registrar(ctx: ContextoDeAcao, acao: NovaAcao) {
  if (!podePersistir(ctx.aceite)) throw new ColetaNaoLiberada(ctx.aceite?.motivo ?? "nao_decidido");
  return registrarAcao(ctx.banco, ctx.pessoa, ctx.geracao, (sequencia) => ({ ...acao, id: ctx.novoId(), momento: ctx.agora(), sequencia }) as Operacao);
}

export const definirMarcacao = (ctx: ContextoDeAcao, alvo: { versao: string; livro: string; capitulo: number; versiculo: number }, marcada: boolean) =>
  registrar(ctx, { tipo: "definir_marcacao", ...alvo, marcada });
export const definirPosicao = (ctx: ContextoDeAcao, alvo: { versao: string; livro: string; capitulo: number }) => registrar(ctx, { tipo: "definir_posicao", ...alvo });
export const definirPreferencia = (ctx: ContextoDeAcao, versao: string) => registrar(ctx, { tipo: "definir_preferencia", versao });

// ─── Ciclo de sincronização ──────────────────────────────────────────────────────────────────────────────────────────────

export type ContextoDeSync = { banco: Banco; rpc: Rpc; pessoa: string | null; aceite: EstadoDoAceite | null | undefined };

const pendentesDe = async (banco: Banco, pessoa: string, geracao: string) => {
  const l = await lerPessoal(banco, pessoa, geracao);
  return l.ok ? l.dados.fila.length : 0;
};

const falhaLocal = (e: ErroPessoal): ResultadoDaSincronizacao => ({ ok: false, motivo: e === "visitante" ? "visitante" : "armazenamento", pendentes: 0 });

/**
 * Um ciclo completo: (1) confere a geração no servidor ANTES de enviar qualquer coisa; geração diferente descarta estado e fila locais;
 * (2) consome todas as páginas do servidor; (3) envia a fila em lotes de até 100. Erro de rede preserva a fila. `relogio_invalido`
 * preserva a pendência sem alterar o instante. Nunca roda sem aceite ativo.
 */
export async function sincronizar(ctx: ContextoDeSync): Promise<ResultadoDaSincronizacao> {
  if (!ctx.pessoa) return { ok: false, motivo: "visitante", pendentes: 0 };
  if (!podePersistir(ctx.aceite)) return { ok: false, motivo: "aceite", pendentes: 0 };
  const pessoa = ctx.pessoa;

  const dono = await lerDonoPessoal(ctx.banco);
  if (!dono.ok) return falhaLocal(dono.erro);
  let geracao = dono.dono && dono.dono.pessoa === pessoa ? dono.dono.geracao : null; // outra pessoa: nada do banco antigo vale
  let reiniciado = false;
  let desde = 0;

  // Passo 1 e 2: leitura (confere geração e consome as páginas).
  for (let voltas = 0; voltas < 3; voltas += 1) {
    let cursor: unknown = null;
    let reiniciou = false;
    const paginas: { ops: Operacao[]; ate: number }[] = [];
    for (;;) {
      const r = await ctx.rpc.lerEstado(geracao, desde, cursor);
      if (r.error) return { ok: false, motivo: codigoDoErro(r.error), pendentes: geracao ? await pendentesDe(ctx.banco, pessoa, geracao) : 0 };
      const d = r.data as { reiniciar: boolean; geracao: string; revisao_ate: number; estado?: EstadoDoServidor; marcacoes?: MarcaDoServidor[]; proximo_cursor?: unknown };
      if (d.reiniciar || geracao === null) {
        // Geração desconhecida ou divergente: troca ou adota; fila velha é descartada pelo armazenamento.
        reiniciado = reiniciado || d.reiniciar || (dono.dono?.pessoa === pessoa && dono.dono.geracao !== d.geracao);
        const adotar = geracao === null ? await entrarPessoal(ctx.banco, pessoa, d.geracao) : await trocarGeracao(ctx.banco, pessoa, d.geracao);
        if (!adotar.ok) return falhaLocal(adotar.erro);
        reiniciado = reiniciado || (geracao === null && dono.dono?.pessoa === pessoa);
        geracao = d.geracao;
        desde = 0;
        reiniciou = true;
        break;
      }
      paginas.push({ ops: operacoesDoServidor(d.marcacoes ?? [], d.estado ?? null), ate: d.revisao_ate });
      if (!d.proximo_cursor) break;
      cursor = d.proximo_cursor;
    }
    if (reiniciou) continue;
    // Só avança o ponto de leitura depois de consumir TODAS as páginas.
    const todas = paginas.flatMap((p) => p.ops);
    const ate = paginas.at(-1)?.ate ?? desde;
    const m = await mesclarDoServidor(ctx.banco, pessoa, geracao!, todas, ate);
    if (!m.ok) return falhaLocal(m.erro);
    break;
  }
  if (geracao === null) return { ok: false, motivo: "rede", pendentes: 0 };

  // Passo 3: envio em lotes.
  let enviadas = 0;
  for (;;) {
    const l = await lerPessoal(ctx.banco, pessoa, geracao);
    if (!l.ok) return falhaLocal(l.erro);
    const lote = l.dados.fila.slice(0, LOTE_MAXIMO);
    if (lote.length === 0) return { ok: true, enviadas, pendentes: 0, reiniciado };
    const r = await ctx.rpc.aplicarOperacoes(geracao, lote.map(paraOperacaoRpc));
    if (r.error) {
      const codigo = codigoDoErro(r.error);
      if (codigo === "geracao_obsoleta") {
        // Limpeza no servidor: a fila anterior não vale; recomeça lendo o estado novo.
        const t = await trocarGeracao(ctx.banco, pessoa, geracao);
        if (!t.ok) return falhaLocal(t.erro);
        return sincronizar(ctx);
      }
      return { ok: false, motivo: codigo, pendentes: l.dados.fila.length };
    }
    const resultados = ((r.data as { resultados?: { id: string; resultado: Resultado }[] }).resultados ?? []).map((x) => x.id);
    const rm = await removerDaFila(ctx.banco, pessoa, geracao, new Set(resultados));
    if (!rm.ok) return falhaLocal(rm.erro);
    enviadas += resultados.length;
    if (resultados.length === 0) return { ok: false, motivo: "rede", pendentes: l.dados.fila.length };
  }
}
