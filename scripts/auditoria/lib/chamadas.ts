// Contagem das chamadas que o SERVIDOR faz ao Supabase para montar uma tela (feature 009).
//
// Por que contar chamadas e não só medir tempo: o tempo muda com a máquina e com a distância até o
// banco, mas a PROFUNDIDADE SEQUENCIAL (quantas chamadas esperam uma pela outra) é a mesma em
// qualquer ambiente. Ela separa "o código faz idas e vindas demais" de "o plano gratuito tem
// distância". O registro nunca guarda corpo, cabeçalho nem token: só método, caminho, início e fim.

export type Chamada = { metodo: string; caminho: string; inicio: number; fim: number };
export type TipoDeChamada = "auth" | "tabelas" | "funcoes" | "outras";

/** `/auth/v1/…` = autenticação; `/rest/v1/rpc/<nome>` = função; `/rest/v1/<tabela>` = tabela. */
export function classificar(caminho: string): TipoDeChamada {
  const semConsulta = caminho.split("?")[0];
  if (semConsulta.startsWith("/auth/v1/")) return "auth";
  if (semConsulta.startsWith("/rest/v1/rpc/")) return "funcoes";
  if (semConsulta.startsWith("/rest/v1/")) return "tabelas";
  return "outras";
}

/**
 * Maior cadeia de chamadas sem sobreposição no tempo: uma só entra na cadeia se começou quando (ou
 * depois que) a anterior terminou. Duas chamadas em paralelo valem 1; três em fila valem 3.
 */
export function profundidadeSequencial(chamadas: readonly Chamada[]): number {
  const ordenadas = [...chamadas].sort((a, b) => a.inicio - b.inicio || a.fim - b.fim);
  const profundidade: number[] = [];
  let maior = 0;
  for (let i = 0; i < ordenadas.length; i++) {
    let melhor = 0;
    for (let j = 0; j < i; j++) {
      if (ordenadas[j].fim <= ordenadas[i].inicio && profundidade[j] > melhor) melhor = profundidade[j];
    }
    profundidade[i] = melhor + 1;
    if (profundidade[i] > maior) maior = profundidade[i];
  }
  return maior;
}

/**
 * Chamadas REDUNDANTES: mesmo método, caminho e consulta feitos mais de uma vez. Três iguais valem
 * duas repetidas (a primeira era necessária).
 */
export function repetidas(chamadas: readonly Chamada[]): number {
  const contagem = new Map<string, number>();
  for (const c of chamadas) {
    const chave = `${c.metodo} ${c.caminho}`;
    contagem.set(chave, (contagem.get(chave) ?? 0) + 1);
  }
  let extras = 0;
  for (const n of contagem.values()) if (n > 1) extras += n - 1;
  return extras;
}

export type ResumoDeChamadas = {
  total: number;
  auth: number;
  tabelas: number;
  funcoes: number;
  sequenciais: number;
  repetidas: number;
};

export function resumirChamadas(chamadas: readonly Chamada[]): ResumoDeChamadas {
  const porTipo = { auth: 0, tabelas: 0, funcoes: 0, outras: 0 };
  for (const c of chamadas) porTipo[classificar(c.caminho)]++;
  return {
    total: chamadas.length,
    auth: porTipo.auth,
    tabelas: porTipo.tabelas,
    funcoes: porTipo.funcoes,
    sequenciais: profundidadeSequencial(chamadas),
    repetidas: repetidas(chamadas),
  };
}

/**
 * Fica só com as chamadas que COMEÇARAM dentro da janela de uma requisição de página (do início da
 * navegação ao fim da resposta do documento). Deixa de fora, por exemplo, as pré-buscas de links que o
 * navegador faz depois que a página já abriu.
 */
export function naJanela(chamadas: readonly Chamada[], janela: { inicio: number; fim: number }): Chamada[] {
  return chamadas.filter((c) => c.inicio >= janela.inicio && c.inicio <= janela.fim);
}

// Parâmetros de consulta que parecem credencial. O Supabase manda a chave em cabeçalho, não na URL,
// mas a regra vale mesmo assim: nenhum token entra no registro, nem por descuido.
const PARAMETRO_SECRETO = /^(apikey|access_token|refresh_token|token|authorization|password|secret)$/i;

function semSegredos(caminho: string): string {
  const [rota, consulta] = caminho.split("?", 2);
  if (consulta === undefined) return rota;
  const restante = consulta.split("&").filter((par) => !PARAMETRO_SECRETO.test(par.split("=")[0]));
  return restante.length > 0 ? `${rota}?${restante.join("&")}` : rota;
}

/**
 * Lê uma linha do registro do servidor (JSON por linha). Guarda SÓ os quatro campos conhecidos,
 * mesmo que a linha traga outros (cabeçalhos, corpo, cookies). Linha quebrada ou incompleta vira
 * null: melhor perder uma chamada do que inventar uma.
 */
export function lerRegistro(linha: string): Chamada | null {
  let bruto: unknown;
  try {
    bruto = JSON.parse(linha);
  } catch {
    return null;
  }
  if (!bruto || typeof bruto !== "object") return null;
  const { metodo, caminho, inicio, fim } = bruto as Record<string, unknown>;
  if (typeof metodo !== "string" || typeof caminho !== "string") return null;
  if (typeof inicio !== "number" || typeof fim !== "number" || !Number.isFinite(inicio) || !Number.isFinite(fim)) return null;
  return { metodo: metodo.toUpperCase(), caminho: semSegredos(caminho), inicio, fim };
}
