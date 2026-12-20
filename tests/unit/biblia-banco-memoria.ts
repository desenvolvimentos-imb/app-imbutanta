// Banco em memória para testar as regras de `armazenamento.ts` sem navegador: transação tudo-ou-nada (rollback se a função lançar).
import type { Banco, Tx } from "@/lib/biblia/armazenamento";

export type Falha = { aoGravarEm?: string; erro?: unknown; apagado?: boolean };

export function criarBancoMemoria(falha: Falha = {}): Banco & { lojas: Map<string, Map<string, unknown>>; falha: Falha } {
  const lojas = new Map<string, Map<string, unknown>>();
  let fila: Promise<unknown> = Promise.resolve();
  const loja = (m: Map<string, Map<string, unknown>>, n: string) => m.get(n) ?? m.set(n, new Map()).get(n)!;
  return {
    lojas,
    falha,
    transacao(usadas, modo, fn) {
      const rodar = async () => {
        const copia = new Map([...lojas].map(([n, l]) => [n, new Map(l)]));
        const tx: Tx = {
          obter: async (l, c) => {
            const v = loja(copia, l).get(c);
            return v === undefined ? undefined : (structuredClone(v) as never);
          },
          gravar: async (l, c, v) => {
            if (modo === "leitura" || !usadas.includes(l)) throw new Error("fora da transação");
            if (falha.aoGravarEm === l) throw falha.erro;
            loja(copia, l).set(c, structuredClone(v));
          },
          apagar: async (l, c) => void loja(copia, l).delete(c),
          chaves: async (l) => [...loja(copia, l).keys()],
          limpar: async (l) => void loja(copia, l).clear(),
        };
        const r = await fn(tx); // lançou → copia descartada
        if (modo === "escrita") for (const [n, l] of copia) lojas.set(n, l);
        return r;
      };
      const p = fila.then(rodar, rodar);
      fila = p.catch(() => undefined);
      return p;
    },
    apagarTudo: async () => {
      lojas.clear();
      falha.apagado = true;
    },
  };
}
