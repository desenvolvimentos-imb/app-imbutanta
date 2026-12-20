// FILA E ORDEM DE CONFLITO (feature 030, FR-022/023): modelo PURO do que o banco (`biblia_aplicar_operacoes`, T010) e o aparelho
// fazem com as operações pessoais. Serve de especificação executável para os testes e para a sincronização. Nada aqui grava.
// Contrato: contracts/banco-e-sincronizacao.md ("Ordem de conflito" e "Protocolo cliente").
//
// Regras: operações DEFINEM estado (nunca alternam); vence o maior (momento, sequência, id); desmarcar deixa tombstone; limpar troca
// a geração e a fila de geração antiga é descartada; instante > hora do servidor + 5 min é `relogio_invalido`. Relógios offline
// arbitrariamente errados não permitem saber a ordem física real: a limitação é aceita e documentada, não "resolvida".

export const TOLERANCIA_RELOGIO_MS = 5 * 60 * 1000;
export const LOTE_MAXIMO = 100;
export const LOTE_MAXIMO_BYTES = 64 * 1024;

export type Relogio = { momento: number; sequencia: number; operacao: string };

export type Operacao =
  | { id: string; tipo: "definir_marcacao"; momento: number; sequencia: number; versao: string; livro: string; capitulo: number; versiculo: number; marcada: boolean }
  | { id: string; tipo: "definir_posicao"; momento: number; sequencia: number; versao: string; livro: string; capitulo: number }
  | { id: string; tipo: "definir_preferencia"; momento: number; sequencia: number; versao: string };

export type EstadoPessoal = {
  geracao: string;
  revisao: number;
  /** Chave `versao|livro|capitulo|versiculo`. `marcada: false` é o tombstone. */
  marcacoes: ReadonlyMap<string, { marcada: boolean; relogio: Relogio }>;
  posicao?: { versao: string; livro: string; capitulo: number; relogio: Relogio };
  preferencia?: { versao: string; relogio: Relogio };
};

export type Resultado = "aplicada" | "repetida" | "superada";
export type ErroDeLote = "geracao_obsoleta" | "lote_invalido" | "relogio_invalido";

export const estadoInicial = (geracao: string): EstadoPessoal => ({ geracao, revisao: 0, marcacoes: new Map() });

const relogioDe = (o: Operacao): Relogio => ({ momento: o.momento, sequencia: o.sequencia, operacao: o.id });

/** Ordem total: (momento, sequência, id). Positivo se `a` é mais recente que `b`. O empate final por id não promete cronologia física. */
export function compararRelogios(a: Relogio, b: Relogio): number {
  if (a.momento !== b.momento) return a.momento < b.momento ? -1 : 1;
  if (a.sequencia !== b.sequencia) return a.sequencia < b.sequencia ? -1 : 1;
  return a.operacao === b.operacao ? 0 : a.operacao < b.operacao ? -1 : 1;
}

export const chaveDaMarcacao = (o: { versao: string; livro: string; capitulo: number; versiculo: number }) =>
  `${o.versao}|${o.livro}|${o.capitulo}|${o.versiculo}`;

function decidir(atual: Relogio | undefined, novo: Relogio, mesmoValor: boolean): Resultado {
  if (!atual) return "aplicada";
  if (atual.operacao === novo.operacao) return mesmoValor ? "repetida" : "superada";
  return compararRelogios(novo, atual) > 0 ? "aplicada" : "superada";
}

/** Aplica UMA operação (já validada). Retorna o novo estado e o resultado; `revisao` só sobe quando algo muda. */
export function aplicarOperacao(estado: EstadoPessoal, op: Operacao): { estado: EstadoPessoal; resultado: Resultado } {
  const novo = relogioDe(op);
  if (op.tipo === "definir_marcacao") {
    const chave = chaveDaMarcacao(op);
    const atual = estado.marcacoes.get(chave);
    const r = decidir(atual?.relogio, novo, atual?.marcada === op.marcada);
    if (r !== "aplicada") return { estado, resultado: r };
    const marcacoes = new Map(estado.marcacoes);
    marcacoes.set(chave, { marcada: op.marcada, relogio: novo });
    return { estado: { ...estado, revisao: estado.revisao + 1, marcacoes }, resultado: r };
  }
  if (op.tipo === "definir_posicao") {
    const p = estado.posicao;
    const r = decidir(p?.relogio, novo, p?.versao === op.versao && p.livro === op.livro && p.capitulo === op.capitulo);
    if (r !== "aplicada") return { estado, resultado: r };
    return { estado: { ...estado, revisao: estado.revisao + 1, posicao: { versao: op.versao, livro: op.livro, capitulo: op.capitulo, relogio: novo } }, resultado: r };
  }
  const p = estado.preferencia;
  const r = decidir(p?.relogio, novo, p?.versao === op.versao);
  if (r !== "aplicada") return { estado, resultado: r };
  return { estado: { ...estado, revisao: estado.revisao + 1, preferencia: { versao: op.versao, relogio: novo } }, resultado: r };
}

/**
 * Aplica um lote inteiro ou nada (lote inválido falha inteiro, sem escrita parcial). `horaDoServidor` em ms.
 * Instante acima de hora + 5 min recusa o lote com `relogio_invalido` (a ação fica pendente no aparelho).
 */
export function aplicarLote(
  estado: EstadoPessoal,
  geracao: string,
  operacoes: readonly Operacao[],
  horaDoServidor: number,
): { ok: true; estado: EstadoPessoal; resultados: Resultado[] } | { ok: false; erro: ErroDeLote } {
  if (geracao !== estado.geracao) return { ok: false, erro: "geracao_obsoleta" };
  if (operacoes.length < 1 || operacoes.length > LOTE_MAXIMO) return { ok: false, erro: "lote_invalido" };
  if (JSON.stringify(operacoes).length > LOTE_MAXIMO_BYTES) return { ok: false, erro: "lote_invalido" };
  if (operacoes.some((o) => !Number.isFinite(o.momento) || !Number.isInteger(o.sequencia) || o.sequencia < 0 || !o.id)) return { ok: false, erro: "lote_invalido" };
  if (operacoes.some((o) => o.momento > horaDoServidor + TOLERANCIA_RELOGIO_MS)) return { ok: false, erro: "relogio_invalido" };
  let atual = estado;
  const resultados: Resultado[] = [];
  for (const o of operacoes) {
    const r = aplicarOperacao(atual, o);
    atual = r.estado;
    resultados.push(r.resultado);
  }
  return { ok: true, estado: atual, resultados };
}

/** Limpar remove marcações, tombstones, posição e preferência e TROCA a geração: filas antigas não ressuscitam nada. */
export const limparDados = (estado: EstadoPessoal, novaGeracao: string): EstadoPessoal => ({
  geracao: novaGeracao,
  revisao: estado.revisao + 1,
  marcacoes: new Map(),
});

// ─── Relógio do aparelho ─────────────────────────────────────────────────────────────────────────────────────────────

/** Diferença servidor − aparelho, calculada no ponto médio do pedido/resposta. Some-se ao relógio local para obter o instante. */
export const calibrar = (horaDoServidor: number, enviadoEm: number, recebidoEm: number): number => horaDoServidor - (enviadoEm + recebidoEm) / 2;

/** Instante da ação: relógio local + calibração, nunca menor que o último já usado (monotônico na sessão). */
export const momentoDaAcao = (agoraLocal: number, calibracao: number, ultimo: number): number => Math.max(Math.round(agoraLocal + calibracao), ultimo);

// ─── Fila local (por pessoa e geração) ───────────────────────────────────────────────────────────────────────────────────

export type FilaPessoal = { pessoa: string; geracao: string; proximaSequencia: number; itens: readonly Operacao[] };

export const filaVazia = (pessoa: string, geracao: string): FilaPessoal => ({ pessoa, geracao, proximaSequencia: 1, itens: [] });

/** Acrescenta uma operação (a sequência cresce no aparelho). Quem chama grava o efeito local e a fila na MESMA transação. */
export function enfileirar(fila: FilaPessoal, criar: (sequencia: number) => Operacao): { fila: FilaPessoal; operacao: Operacao } {
  const operacao = criar(fila.proximaSequencia);
  return { fila: { ...fila, proximaSequencia: fila.proximaSequencia + 1, itens: [...fila.itens, operacao] }, operacao };
}

/** Tira da fila o que o servidor confirmou ou superou (aplicada, repetida e superada saem; erro não sai). */
export const removerEnviadas = (fila: FilaPessoal, ids: ReadonlySet<string>): FilaPessoal => ({ ...fila, itens: fila.itens.filter((o) => !ids.has(o.id)) });

/** A fila nunca passa de uma conta para outra nem de uma geração para outra: nesses casos ela é descartada. */
export function validarFila(fila: FilaPessoal, pessoaAtual: string | null, geracaoAtual: string): FilaPessoal | null {
  if (pessoaAtual === null || fila.pessoa !== pessoaAtual || fila.geracao !== geracaoAtual) return null;
  return fila;
}

/** Lote de até 100 operações, na ordem da fila. */
export const proximoLote = (fila: FilaPessoal): Operacao[] => fila.itens.slice(0, LOTE_MAXIMO) as Operacao[];

/** Instantes de retry (ms): 1, 2, 5, 10 e no máximo 20 segundos, com jitter de ±20% (limitado a 20 s). `aleatorio` em [0,1). */
export function esperaDeRetry(tentativa: number, aleatorio: () => number = Math.random): number {
  const base = [1000, 2000, 5000, 10000, 20000][Math.min(Math.max(tentativa, 0), 4)];
  return Math.min(20000, Math.round(base * (0.8 + aleatorio() * 0.4)));
}
