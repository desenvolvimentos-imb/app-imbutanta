// Quais políticas de acesso por linha (RLS) chamam uma função e se essa chamada roda POR LINHA
// (feature 009; contrato de medições, item 3). Só lógica pura: o texto das políticas vem do `pg_policies`
// e o das funções do `pg_proc`, lidos pelo `explicar-consultas.ts`.
//
// Critério (heurística, declarada como tal no relatório): uma chamada a uma função do projeto (ou a
// `auth.uid()`/`auth.jwt()`) dentro da política roda por linha, a não ser que esteja embrulhada em
// `(SELECT função(...))`, que o Postgres calcula uma vez por consulta (InitPlan). A evidência de que de fato
// roda muitas vezes vem do `pg_stat_xact_user_functions` (nº de chamadas da função na consulta), não desta
// leitura do texto; o texto só aponta onde olhar.

export type Funcao = { volatilidade: "i" | "s" | "v"; definidor: boolean };

export type Politica = {
  schemaname: string;
  tablename: string;
  policyname: string;
  cmd: string;
  qual: string;
  with_check: string;
};

export type ChamadaEmPolitica = {
  funcao: string;
  /** Tem argumento (tipicamente uma coluna da linha): a chamada muda de uma linha para outra. */
  comArgumentos: boolean;
  /** Dentro de `(SELECT ...)`: calculada uma vez por consulta. */
  embrulhada: boolean;
  volatilidade: Funcao["volatilidade"];
  definidor: boolean;
  /** `true` quando a chamada não está embrulhada: o Postgres a avalia para cada linha que examina. */
  porLinha: boolean;
};

export type PoliticaComFuncoes = Politica & { chamadas: ChamadaEmPolitica[] };

const CHAMADA = /\b((?:[a-z_][a-z0-9_]*\.)?[a-z_][a-z0-9_]*)\s*\(/gi;

/** Texto entre o parêntese que abre em `abre` e o que o fecha (os aninhados contam). */
function argumentosDe(texto: string, abre: number): string {
  let nivel = 0;
  for (let i = abre; i < texto.length; i++) {
    if (texto[i] === "(") nivel++;
    else if (texto[i] === ")" && --nivel === 0) return texto.slice(abre + 1, i);
  }
  return texto.slice(abre + 1);
}

/** Chaves do mapa de funções: `public.nome` e `auth.nome`. Sem esquema, vale `public` (o que o `pg_policies` mostra). */
function procurar(funcoes: Readonly<Record<string, Funcao>>, nome: string): { chave: string; funcao: Funcao } | null {
  const chave = nome.includes(".") ? nome : `public.${nome}`;
  const funcao = funcoes[chave];
  return funcao ? { chave, funcao } : null;
}

export function chamadasDaExpressao(expressao: string, funcoes: Readonly<Record<string, Funcao>>): ChamadaEmPolitica[] {
  const achadas: ChamadaEmPolitica[] = [];
  for (const m of expressao.matchAll(CHAMADA)) {
    const alvo = procurar(funcoes, m[1]);
    if (!alvo) continue; // operador, EXISTS, cast ou função do próprio Postgres: não é do projeto
    const inicio = m.index ?? 0;
    const abre = inicio + m[0].length - 1;
    const embrulhada = /\(\s*SELECT\s+$/i.test(expressao.slice(Math.max(0, inicio - 16), inicio));
    achadas.push({
      funcao: alvo.chave,
      comArgumentos: argumentosDe(expressao, abre).trim() !== "",
      embrulhada,
      volatilidade: alvo.funcao.volatilidade,
      definidor: alvo.funcao.definidor,
      porLinha: !embrulhada,
    });
  }
  return achadas;
}

export function analisarPoliticas(politicas: readonly Politica[], funcoes: Readonly<Record<string, Funcao>>): PoliticaComFuncoes[] {
  return politicas.map((p) => ({ ...p, chamadas: chamadasDaExpressao(`${p.qual ?? ""} ${p.with_check ?? ""}`, funcoes) }));
}

/** Só as políticas com ao menos uma chamada que roda por linha. */
export const comFuncaoPorLinha = (politicas: readonly PoliticaComFuncoes[]): PoliticaComFuncoes[] =>
  politicas.filter((p) => p.chamadas.some((c) => c.porLinha));
