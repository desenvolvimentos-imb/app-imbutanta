// ARMAZENAMENTO NO APARELHO (feature 030, T014): IndexedDB PÚBLICO (corpus por versão/revisão) e PESSOAL (estado + fila).
// Contrato: data-model.md §4 e contracts/banco-e-sincronizacao.md ("Protocolo cliente"). Só navegador; nada aqui fala com a rede,
// com o service worker (T015) ou com as RPCs (T010).
//
// Duas camadas: (1) `Banco`, um pedaço mínimo de IndexedDB (transação sobre lojas chave→valor) com implementação real
// `abrirBancoIndexedDB`; (2) regras de negócio que só dependem de `Banco` e por isso são testadas sem navegador.
// IMPORTANTE: dentro de `transacao`, `fn` só pode aguardar operações do próprio `Tx`; qualquer outro await fecha a transação do IndexedDB.
import { aplicarOperacao, enfileirar, filaVazia, type EstadoPessoal, type Operacao } from "./fila";

// ─── Camada 1: banco ─────────────────────────────────────────────────────────────────────────────────────────────────────

export interface Tx {
  obter<T>(loja: string, chave: string): Promise<T | undefined>;
  gravar(loja: string, chave: string, valor: unknown): Promise<void>;
  apagar(loja: string, chave: string): Promise<void>;
  chaves(loja: string): Promise<string[]>;
  limpar(loja: string): Promise<void>;
}

export interface Banco {
  /** Tudo ou nada: se `fn` lançar ou o commit falhar, nenhuma escrita vale. */
  transacao<T>(lojas: readonly string[], modo: "leitura" | "escrita", fn: (tx: Tx) => Promise<T>): Promise<T>;
  /** Remove o banco inteiro (saída da conta). */
  apagarTudo(): Promise<void>;
}

export type MotivoFalha = "quota" | "indisponivel";

/** Classifica erro do navegador: cota esgotada é diferente de armazenamento indisponível (modo privado, bloqueado, corrompido). */
export function motivoDaFalha(e: unknown): MotivoFalha {
  const nome = (e as { name?: string } | null)?.name;
  return nome === "QuotaExceededError" ? "quota" : "indisponivel";
}

export class FalhaDeArmazenamento extends Error {
  constructor(readonly motivo: MotivoFalha, causa?: unknown) {
    super(`armazenamento_${motivo}`, { cause: causa });
  }
}

const aguardar = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((ok, erro) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });

/** Implementação real. Falha com `FalhaDeArmazenamento` se IndexedDB não existir ou não abrir. */
export async function abrirBancoIndexedDB(nome: string, lojas: readonly string[], versao = 1): Promise<Banco> {
  if (typeof indexedDB === "undefined") throw new FalhaDeArmazenamento("indisponivel");
  const abrir = () =>
    new Promise<IDBDatabase>((ok, erro) => {
      const req = indexedDB.open(nome, versao);
      req.onupgradeneeded = () => {
        for (const l of lojas) if (!req.result.objectStoreNames.contains(l)) req.result.createObjectStore(l);
      };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => erro(req.error);
      req.onblocked = () => erro(new Error("bloqueado"));
    });
  let db: IDBDatabase;
  try {
    db = await abrir();
  } catch (e) {
    throw new FalhaDeArmazenamento(motivoDaFalha(e), e);
  }
  db.onversionchange = () => db.close();
  return {
    transacao: (usadas, modo, fn) =>
      new Promise((ok, erro) => {
        let t: IDBTransaction;
        try {
          t = db.transaction([...usadas], modo === "leitura" ? "readonly" : "readwrite");
        } catch (e) {
          return erro(new FalhaDeArmazenamento(motivoDaFalha(e), e));
        }
        let resultado: unknown;
        let falha: unknown;
        const tx: Tx = {
          obter: (l, c) => aguardar(t.objectStore(l).get(c)),
          gravar: async (l, c, v) => void (await aguardar(t.objectStore(l).put(v, c))),
          apagar: async (l, c) => void (await aguardar(t.objectStore(l).delete(c))),
          chaves: async (l) => (await aguardar(t.objectStore(l).getAllKeys())).map(String),
          limpar: async (l) => void (await aguardar(t.objectStore(l).clear())),
        };
        t.oncomplete = () => ok(resultado as never);
        t.onabort = () => erro(new FalhaDeArmazenamento(motivoDaFalha(falha ?? t.error), falha ?? t.error));
        t.onerror = () => void 0; // o abort que se segue reporta
        fn(tx).then(
          (r) => void (resultado = r),
          (e) => {
            falha = e;
            try {
              t.abort();
            } catch {
              /* já encerrada */
            }
          },
        );
      }),
    apagarTudo: () =>
      new Promise<void>((ok, erro) => {
        db.close();
        const r = indexedDB.deleteDatabase(nome);
        r.onsuccess = () => ok();
        r.onerror = () => erro(new FalhaDeArmazenamento(motivoDaFalha(r.error), r.error));
        r.onblocked = () => ok(); // apaga assim que as outras abas fecharem (onversionchange acima)
      }),
  };
}

// ─── Camada 2a: corpus público ──────────────────────────────────────────────────────────────────────────────────────────────

export const BANCO_PUBLICO = "imbutanta-biblia-publico";
const L_MANIFESTOS = "manifestos";
const L_PARTES = "partes";
const L_PREF = "preferencia_visitante";
const LOJAS_PUBLICO = [L_MANIFESTOS, L_PARTES, L_PREF] as const;
export const abrirPublico = () => abrirBancoIndexedDB(BANCO_PUBLICO, LOJAS_PUBLICO);

export type ArquivoEsperado = { caminho: string; bytes: number; digest: string };
export type EstadoDoDownload = "baixando" | "parcial" | "pronto" | "invalido";

/** Progresso e manifesto de UMA versão/revisão. `pronto` só é gravado por `concluirDownload`, depois da conferência completa. */
export type RegistroDownload = {
  versao: string;
  revisao: string;
  estado: EstadoDoDownload;
  arquivos: ArquivoEsperado[];
  /** Cópia do manifesto validado (créditos, atribuição, índice), opaca para este módulo. */
  manifesto: unknown;
  recebidos: number;
  motivo?: MotivoFalha | "integridade";
};

const chaveVR = (versao: string, revisao: string) => `${versao}|${revisao}`;
const chaveParte = (versao: string, revisao: string, caminho: string) => `${versao}|${revisao}|${caminho}`;

const sha256 = async (texto: string): Promise<string> => {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return `sha256-${[...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
};
const bytesDe = (texto: string) => new TextEncoder().encode(texto).length;

export type ResultadoDeEscrita = { ok: true } | { ok: false; motivo: MotivoFalha | "integridade" | "inexistente" };

async function protegido(fn: () => Promise<ResultadoDeEscrita>): Promise<ResultadoDeEscrita> {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, motivo: e instanceof FalhaDeArmazenamento ? e.motivo : motivoDaFalha(e) };
  }
}

/** Começa (ou recomeça) o download de uma versão/revisão. Revisão já `pronta` não é rebaixada. */
export const iniciarDownload = (banco: Banco, versao: string, revisao: string, manifesto: unknown, arquivos: ArquivoEsperado[]): Promise<ResultadoDeEscrita> =>
  protegido(async () => {
    await banco.transacao([L_MANIFESTOS], "escrita", async (tx) => {
      const atual = await tx.obter<RegistroDownload>(L_MANIFESTOS, chaveVR(versao, revisao));
      if (atual?.estado === "pronto") return;
      const reg: RegistroDownload = { versao, revisao, estado: "baixando", arquivos, manifesto, recebidos: 0 };
      await tx.gravar(L_MANIFESTOS, chaveVR(versao, revisao), reg);
    });
    return { ok: true };
  });

/** Grava uma parte baixada. Quota/erro deixa o registro `parcial` (partes já gravadas continuam, o download pode ser retomado). */
export async function gravarParte(banco: Banco, versao: string, revisao: string, caminho: string, conteudo: string): Promise<ResultadoDeEscrita> {
  const r = await protegido(async () => {
    return banco.transacao([L_MANIFESTOS, L_PARTES], "escrita", async (tx): Promise<ResultadoDeEscrita> => {
      const reg = await tx.obter<RegistroDownload>(L_MANIFESTOS, chaveVR(versao, revisao));
      if (!reg || !reg.arquivos.some((a) => a.caminho === caminho)) return { ok: false, motivo: "inexistente" };
      if (reg.estado === "pronto") return { ok: true };
      await tx.gravar(L_PARTES, chaveParte(versao, revisao, caminho), conteudo);
      const recebidos = (await tx.chaves(L_PARTES)).filter((c) => c.startsWith(`${versao}|${revisao}|`)).length;
      await tx.gravar(L_MANIFESTOS, chaveVR(versao, revisao), { ...reg, estado: "baixando", recebidos } satisfies RegistroDownload);
      return { ok: true };
    });
  });
  if (!r.ok && r.motivo !== "inexistente") await marcarParcial(banco, versao, revisao, r.motivo);
  return r;
}

async function marcarParcial(banco: Banco, versao: string, revisao: string, motivo: MotivoFalha | "integridade"): Promise<void> {
  try {
    await banco.transacao([L_MANIFESTOS], "escrita", async (tx) => {
      const reg = await tx.obter<RegistroDownload>(L_MANIFESTOS, chaveVR(versao, revisao));
      if (reg && reg.estado !== "pronto") await tx.gravar(L_MANIFESTOS, chaveVR(versao, revisao), { ...reg, estado: "parcial", motivo });
    });
  } catch {
    /* se nem isso couber, o registro segue como estava: nunca vira `pronto` */
  }
}

/**
 * Confere TUDO (todas as partes presentes, tamanho e digest de cada uma) e só então marca `pronto`, na mesma transação.
 * Divergência: estado `invalido`, partes descartadas, nunca `pronto`. Faltam partes: estado `parcial`.
 * A conferência de digest é feita fora da transação (usa WebCrypto, que não cabe dentro dela) sobre uma leitura única;
 * a gravação de `pronto` confere que as partes não mudaram entre a leitura e a escrita.
 */
export async function concluirDownload(banco: Banco, versao: string, revisao: string): Promise<ResultadoDeEscrita> {
  return protegido(async () => {
    const lido = await banco.transacao([L_MANIFESTOS, L_PARTES], "leitura", async (tx) => {
      const reg = await tx.obter<RegistroDownload>(L_MANIFESTOS, chaveVR(versao, revisao));
      const partes = new Map<string, string>();
      if (reg) for (const a of reg.arquivos) {
        const p = await tx.obter<string>(L_PARTES, chaveParte(versao, revisao, a.caminho));
        if (p !== undefined) partes.set(a.caminho, p);
      }
      return { reg, partes };
    });
    const { reg, partes } = lido;
    if (!reg) return { ok: false, motivo: "inexistente" };
    if (reg.estado === "pronto") return { ok: true };
    if (reg.arquivos.some((a) => !partes.has(a.caminho))) {
      await marcarParcial(banco, versao, revisao, "indisponivel");
      return { ok: false, motivo: "indisponivel" };
    }
    let integro = true;
    for (const a of reg.arquivos) {
      const p = partes.get(a.caminho)!;
      if (bytesDe(p) !== a.bytes || (await sha256(p)) !== a.digest) integro = false;
    }
    if (!integro) {
      await banco.transacao([L_MANIFESTOS, L_PARTES], "escrita", async (tx) => {
        for (const a of reg.arquivos) await tx.apagar(L_PARTES, chaveParte(versao, revisao, a.caminho));
        await tx.gravar(L_MANIFESTOS, chaveVR(versao, revisao), { ...reg, estado: "invalido", recebidos: 0, motivo: "integridade" } satisfies RegistroDownload);
      });
      return { ok: false, motivo: "integridade" };
    }
    return banco.transacao([L_MANIFESTOS, L_PARTES], "escrita", async (tx): Promise<ResultadoDeEscrita> => {
      for (const a of reg.arquivos) {
        if ((await tx.obter<string>(L_PARTES, chaveParte(versao, revisao, a.caminho))) !== partes.get(a.caminho)) return { ok: false, motivo: "integridade" };
      }
      await tx.gravar(L_MANIFESTOS, chaveVR(versao, revisao), { ...reg, estado: "pronto", recebidos: reg.arquivos.length, motivo: undefined } satisfies RegistroDownload);
      return { ok: true };
    });
  });
}

export const lerRegistro = (banco: Banco, versao: string, revisao: string) =>
  banco.transacao([L_MANIFESTOS], "leitura", (tx) => tx.obter<RegistroDownload>(L_MANIFESTOS, chaveVR(versao, revisao)));

/** Conteúdo de uma parte, SÓ se a revisão estiver `pronta`: parcial ou inválida nunca serve leitura offline. */
export const lerParte = (banco: Banco, versao: string, revisao: string, caminho: string) =>
  banco.transacao([L_MANIFESTOS, L_PARTES], "leitura", async (tx) => {
    const reg = await tx.obter<RegistroDownload>(L_MANIFESTOS, chaveVR(versao, revisao));
    return reg?.estado === "pronto" ? tx.obter<string>(L_PARTES, chaveParte(versao, revisao, caminho)) : undefined;
  });

/** Remove revisões diferentes da atual de uma versão (mudança de revisão não mistura partes). A atual não é tocada. */
export const descartarRevisoesAntigas = (banco: Banco, versao: string, revisaoAtual: string) =>
  banco.transacao([L_MANIFESTOS, L_PARTES], "escrita", async (tx) => {
    const antigas = (await tx.chaves(L_MANIFESTOS)).filter((c) => c.startsWith(`${versao}|`) && c !== chaveVR(versao, revisaoAtual));
    const partes = await tx.chaves(L_PARTES);
    for (const c of antigas) await tx.apagar(L_MANIFESTOS, c);
    for (const p of partes) if (antigas.some((c) => p.startsWith(`${c}|`))) await tx.apagar(L_PARTES, p);
  });

/** Preferência de versão do visitante: só a chave da versão, nunca pessoa nem marcações; nunca migrada para uma conta. */
export const gravarPreferenciaVisitante = (banco: Banco, versao: string) => banco.transacao([L_PREF], "escrita", (tx) => tx.gravar(L_PREF, "versao", versao));
export const lerPreferenciaVisitante = (banco: Banco) => banco.transacao([L_PREF], "leitura", (tx) => tx.obter<string>(L_PREF, "versao"));

// ─── Camada 2b: estado e fila pessoais ──────────────────────────────────────────────────────────────────────────────────────

export const BANCO_PESSOAL = "imbutanta-biblia-pessoal";
const L_DONO = "dono";
const L_ESTADO = "estado";
const L_FILA = "fila";
const L_CAPITULOS = "capitulos";
const LOJAS_PESSOAL = [L_DONO, L_ESTADO, L_FILA, L_CAPITULOS] as const;
/** Versão 2: acrescenta a loja `capitulos` (offline privado, T044). Quem já tinha a versão 1 ganha a loja nova no `onupgradeneeded`. */
export const abrirPessoal = () => abrirBancoIndexedDB(BANCO_PESSOAL, LOJAS_PESSOAL, 2);

type Dono = { pessoa: string; geracao: string };
type EstadoSerial = Omit<EstadoPessoal, "marcacoes"> & { marcacoes: [string, { marcada: boolean; relogio: { momento: number; sequencia: number; operacao: string } }][] };
type MetaFila = { proximaSequencia: number; revisaoServidor?: number };

const serializar = (e: EstadoPessoal): EstadoSerial => ({ ...e, marcacoes: [...e.marcacoes] });
const desserializar = (s: EstadoSerial): EstadoPessoal => ({ ...s, marcacoes: new Map(s.marcacoes) });
const chaveDaFila = (sequencia: number) => String(sequencia).padStart(12, "0");

export type ErroPessoal = "visitante" | "dono_divergente" | MotivoFalha;
export type Pessoal = { estado: EstadoPessoal; fila: Operacao[]; proximaSequencia: number; /** Última revisão do servidor já consumida por inteiro. */ revisaoServidor: number };

const donoDe = (tx: Tx) => tx.obter<Dono>(L_DONO, "atual");
const mesmoDono = (d: Dono | undefined, pessoa: string, geracao: string) => !!d && d.pessoa === pessoa && d.geracao === geracao;
const semDono = (pessoa: string | null | undefined): pessoa is null | undefined | "" => !pessoa;

async function zerar(tx: Tx, pessoa: string, geracao: string, estado?: EstadoPessoal) {
  await tx.limpar(L_ESTADO);
  await tx.limpar(L_FILA);
  await tx.limpar(L_CAPITULOS); // outra pessoa ou geração nova: o histórico de capítulos lidos também não vale
  await tx.gravar(L_DONO, "atual", { pessoa, geracao } satisfies Dono);
  await tx.gravar(L_ESTADO, "estado", serializar(estado ?? { geracao, revisao: 0, marcacoes: new Map() }));
  await tx.gravar(L_ESTADO, "meta", { proximaSequencia: filaVazia(pessoa, geracao).proximaSequencia } satisfies MetaFila);
}

async function pessoalSeguro<T>(fn: () => Promise<T>): Promise<T | { ok: false; erro: ErroPessoal }> {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, erro: e instanceof FalhaDeArmazenamento ? e.motivo : motivoDaFalha(e) };
  }
}

/**
 * Entra na conta/geração: se o banco pertence a OUTRA pessoa ou a outra geração, tudo (estado e fila) é descartado numa só
 * transação e o banco passa a ser desta pessoa/geração. Visitante (sem pessoa) nunca ganha banco pessoal.
 */
export async function entrarPessoal(banco: Banco, pessoa: string | null, geracao: string): Promise<{ ok: true; dados: Pessoal; reiniciado: boolean } | { ok: false; erro: ErroPessoal }> {
  if (semDono(pessoa)) return { ok: false, erro: "visitante" };
  return pessoalSeguro(() =>
    banco.transacao([L_DONO, L_ESTADO, L_FILA, L_CAPITULOS], "escrita", async (tx) => {
      const reiniciado = !mesmoDono(await donoDe(tx), pessoa, geracao);
      if (reiniciado) await zerar(tx, pessoa, geracao);
      return { ok: true as const, dados: await lerTudo(tx), reiniciado };
    }),
  );
}

async function lerTudo(tx: Tx): Promise<Pessoal> {
  const s = await tx.obter<EstadoSerial>(L_ESTADO, "estado");
  const meta = await tx.obter<MetaFila>(L_ESTADO, "meta");
  const ids = (await tx.chaves(L_FILA)).sort();
  const fila: Operacao[] = [];
  for (const c of ids) fila.push((await tx.obter<Operacao>(L_FILA, c))!);
  return { estado: desserializar(s!), fila, proximaSequencia: meta?.proximaSequencia ?? 1, revisaoServidor: meta?.revisaoServidor ?? 0 };
}

export async function lerPessoal(banco: Banco, pessoa: string | null, geracao: string): Promise<{ ok: true; dados: Pessoal } | { ok: false; erro: ErroPessoal }> {
  if (semDono(pessoa)) return { ok: false, erro: "visitante" };
  return pessoalSeguro(() =>
    banco.transacao([L_DONO, L_ESTADO, L_FILA], "leitura", async (tx) =>
      mesmoDono(await donoDe(tx), pessoa, geracao) ? { ok: true as const, dados: await lerTudo(tx) } : { ok: false as const, erro: "dono_divergente" as const },
    ),
  );
}

/**
 * Efeito local + item da fila na MESMA transação: ou os dois existem ou nenhum. Em qualquer falha a ação NÃO conta como salva
 * (quem chama mostra indisponibilidade e permite tentar de novo). `criar` recebe a próxima sequência do aparelho.
 */
export async function registrarAcao(
  banco: Banco,
  pessoa: string | null,
  geracao: string,
  criar: (sequencia: number) => Operacao,
): Promise<{ ok: true; operacao: Operacao; estado: EstadoPessoal } | { ok: false; erro: ErroPessoal | "superada" }> {
  if (semDono(pessoa)) return { ok: false, erro: "visitante" };
  return pessoalSeguro(() =>
    banco.transacao([L_DONO, L_ESTADO, L_FILA], "escrita", async (tx) => {
      if (!mesmoDono(await donoDe(tx), pessoa, geracao)) return { ok: false as const, erro: "dono_divergente" as const };
      const atual = await lerTudo(tx);
      const { fila, operacao } = enfileirar({ ...filaVazia(pessoa, geracao), proximaSequencia: atual.proximaSequencia }, criar);
      const r = aplicarOperacao(atual.estado, operacao);
      if (r.resultado === "superada") return { ok: false as const, erro: "superada" as const };
      await tx.gravar(L_ESTADO, "estado", serializar(r.estado));
      await tx.gravar(L_ESTADO, "meta", { proximaSequencia: fila.proximaSequencia, revisaoServidor: atual.revisaoServidor } satisfies MetaFila);
      await tx.gravar(L_FILA, chaveDaFila(operacao.sequencia), operacao);
      return { ok: true as const, operacao, estado: r.estado };
    }),
  );
}

/** Geração e pessoa gravadas neste aparelho (para perguntar ao servidor se ainda valem). Vazio: banco novo. */
export async function lerDonoPessoal(banco: Banco): Promise<{ ok: true; dono: { pessoa: string; geracao: string } | null } | { ok: false; erro: ErroPessoal }> {
  return pessoalSeguro(() => banco.transacao([L_DONO], "leitura", async (tx) => ({ ok: true as const, dono: (await donoDe(tx)) ?? null })));
}

/**
 * Aplica ao estado local o que o servidor devolveu (sem enfileirar nada) e, se `revisaoServidor` vier, avança o ponto de leitura.
 * A ordem de conflito é a mesma do servidor, então reaplicar o que já se tem é inofensivo (repetida/superada).
 */
export async function mesclarDoServidor(
  banco: Banco,
  pessoa: string | null,
  geracao: string,
  operacoes: readonly Operacao[],
  revisaoServidor?: number,
): Promise<{ ok: true; estado: EstadoPessoal } | { ok: false; erro: ErroPessoal }> {
  if (semDono(pessoa)) return { ok: false, erro: "visitante" };
  return pessoalSeguro(() =>
    banco.transacao([L_DONO, L_ESTADO, L_FILA], "escrita", async (tx) => {
      if (!mesmoDono(await donoDe(tx), pessoa, geracao)) return { ok: false as const, erro: "dono_divergente" as const };
      const atual = await lerTudo(tx);
      let estado = atual.estado;
      for (const o of operacoes) estado = aplicarOperacao(estado, o).estado;
      await tx.gravar(L_ESTADO, "estado", serializar(estado));
      if (revisaoServidor !== undefined) {
        await tx.gravar(L_ESTADO, "meta", { proximaSequencia: atual.proximaSequencia, revisaoServidor } satisfies MetaFila);
      }
      return { ok: true as const, estado };
    }),
  );
}

/** Remove da fila o que o servidor confirmou ou superou (nunca o que deu erro). Só para o dono/geração atuais. */
export async function removerDaFila(banco: Banco, pessoa: string | null, geracao: string, ids: ReadonlySet<string>): Promise<{ ok: true } | { ok: false; erro: ErroPessoal }> {
  if (semDono(pessoa)) return { ok: false, erro: "visitante" };
  return pessoalSeguro(() =>
    banco.transacao([L_DONO, L_FILA], "escrita", async (tx) => {
      if (!mesmoDono(await donoDe(tx), pessoa, geracao)) return { ok: false as const, erro: "dono_divergente" as const };
      for (const c of await tx.chaves(L_FILA)) {
        const o = await tx.obter<Operacao>(L_FILA, c);
        if (o && ids.has(o.id)) await tx.apagar(L_FILA, c);
      }
      return { ok: true as const };
    }),
  );
}

/** Geração mudou (limpeza global no servidor): descarta estado e fila antigos e adota o snapshot novo, se houver. */
export async function trocarGeracao(banco: Banco, pessoa: string | null, novaGeracao: string, snapshot?: EstadoPessoal): Promise<{ ok: true } | { ok: false; erro: ErroPessoal }> {
  if (semDono(pessoa)) return { ok: false, erro: "visitante" };
  return pessoalSeguro(() =>
    banco.transacao([L_DONO, L_ESTADO, L_FILA, L_CAPITULOS], "escrita", async (tx) => {
      await zerar(tx, pessoa, novaGeracao, snapshot && snapshot.geracao === novaGeracao ? snapshot : undefined);
      return { ok: true as const };
    }),
  );
}

/** Saída da conta, troca de conta ou limpeza: apaga o banco pessoal inteiro (estado, fila, dono), com ou sem pendência. */
export async function limparPessoal(banco: Banco): Promise<{ ok: true } | { ok: false; erro: ErroPessoal }> {
  try {
    await banco.transacao([L_DONO, L_ESTADO, L_FILA, L_CAPITULOS], "escrita", async (tx) => {
      await tx.limpar(L_DONO);
      await tx.limpar(L_ESTADO);
      await tx.limpar(L_FILA);
      await tx.limpar(L_CAPITULOS);
    });
    await banco.apagarTudo();
    return { ok: true };
  } catch (e) {
    return { ok: false, erro: e instanceof FalhaDeArmazenamento ? e.motivo : motivoDaFalha(e) };
  }
}

// ─── Camada 2c: capítulos lidos, para ler sem internet (offline PRIVADO, T044) ─────────────────────────────────────────────
// Só capítulos que a pessoa já leu, com aceite, neste aparelho; no máximo MAX_CAPITULOS_GUARDADOS (o mais antigo sai primeiro). Mora no
// banco PESSOAL: sai junto na saída da conta, na troca de conta/geração e na retirada do aceite. Nunca há download de versão inteira.

export const MAX_CAPITULOS_GUARDADOS = 60;
export type UnidadeGuardada = { numero: number; segmento?: string; texto: string };
export type CapituloGuardado = { versao: string; livro: string; capitulo: number; unidades: UnidadeGuardada[]; lidoEm: number };
const chaveDoCapitulo = (versao: string, livro: string, capitulo: number) => `${versao}|${livro}|${capitulo}`;

/** Guarda (ou renova) um capítulo lido. Exige que o aparelho seja desta pessoa e geração. Falha de espaço devolve `quota`. */
export async function guardarCapitulo(
  banco: Banco,
  pessoa: string | null,
  geracao: string,
  cap: Omit<CapituloGuardado, "lidoEm">,
  agora: number,
): Promise<{ ok: true } | { ok: false; erro: ErroPessoal }> {
  if (semDono(pessoa)) return { ok: false, erro: "visitante" };
  return pessoalSeguro(() =>
    banco.transacao([L_DONO, L_CAPITULOS], "escrita", async (tx) => {
      if (!mesmoDono(await donoDe(tx), pessoa, geracao)) return { ok: false as const, erro: "dono_divergente" as const };
      await tx.gravar(L_CAPITULOS, chaveDoCapitulo(cap.versao, cap.livro, cap.capitulo), { ...cap, lidoEm: agora } satisfies CapituloGuardado);
      const chaves = await tx.chaves(L_CAPITULOS);
      if (chaves.length > MAX_CAPITULOS_GUARDADOS) {
        const todos = await Promise.all(chaves.map(async (c) => ({ c, em: (await tx.obter<CapituloGuardado>(L_CAPITULOS, c))?.lidoEm ?? 0 })));
        todos.sort((a, b) => a.em - b.em);
        for (const velho of todos.slice(0, chaves.length - MAX_CAPITULOS_GUARDADOS)) await tx.apagar(L_CAPITULOS, velho.c);
      }
      return { ok: true as const };
    }),
  );
}

/** Capítulos guardados neste aparelho (sem o texto), do lido mais recentemente ao mais antigo. Sem dono (nada guardado ou já limpo): lista vazia. */
export async function listarCapitulosGuardados(banco: Banco): Promise<Omit<CapituloGuardado, "unidades">[]> {
  const r = await pessoalSeguro(() =>
    banco.transacao([L_DONO, L_CAPITULOS], "leitura", async (tx) => {
      if (!(await donoDe(tx))) return [] as Omit<CapituloGuardado, "unidades">[];
      const chaves = await tx.chaves(L_CAPITULOS);
      const lista = await Promise.all(chaves.map((c) => tx.obter<CapituloGuardado>(L_CAPITULOS, c)));
      return lista.filter((c): c is CapituloGuardado => !!c).map(({ versao, livro, capitulo, lidoEm }) => ({ versao, livro, capitulo, lidoEm }));
    }),
  );
  return Array.isArray(r) ? r.sort((a, b) => b.lidoEm - a.lidoEm) : [];
}

/** O texto de um capítulo já lido neste aparelho; `null` se não foi guardado. */
export async function lerCapituloGuardado(banco: Banco, versao: string, livro: string, capitulo: number): Promise<CapituloGuardado | null> {
  const r = await pessoalSeguro(() =>
    banco.transacao([L_DONO, L_CAPITULOS], "leitura", async (tx) => ((await donoDe(tx)) ? ((await tx.obter<CapituloGuardado>(L_CAPITULOS, chaveDoCapitulo(versao, livro, capitulo))) ?? null) : null)),
  );
  return r && typeof r === "object" && "unidades" in r ? r : null;
}
