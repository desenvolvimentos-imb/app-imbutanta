// Tamanho do código e peso de contexto (feature 009). "Peso de contexto" = o que é preciso LER para
// fazer uma tarefa típica. Tudo aqui trabalha sobre uma lista de arquivos EM MEMÓRIA
// (`{ caminho, conteudo }`), para ser testável sem tocar o disco; quem lê o disco é o `medir-tamanho.ts`.
// Os tokens são uma ESTIMATIVA (caracteres ÷ 4) só para comparar antes e depois: não são o número
// cobrado por nenhum serviço.

export type Arquivo = { caminho: string; conteudo: string };
export type Totais = { arquivos: number; linhas: number; bytes: number; tokensEstimados: number };
export type Area = { nome: string; prefixos: readonly string[] };

export const LIMITE_LINHAS_GUIA = 150;

/** Linhas de texto; a quebra final não cria uma linha vazia a mais. */
export function contarLinhas(texto: string): number {
  if (texto === "") return 0;
  const quebras = texto.split("\n").length - 1;
  return texto.endsWith("\n") ? quebras : quebras + 1;
}

export function tokensEstimados(caracteres: number): number {
  return Math.ceil(caracteres / 4);
}

export function totaisDe(arquivos: readonly Arquivo[]): Totais {
  let linhas = 0;
  let bytes = 0;
  let caracteres = 0;
  for (const a of arquivos) {
    linhas += contarLinhas(a.conteudo);
    bytes += Buffer.byteLength(a.conteudo, "utf8");
    caracteres += a.conteudo.length;
  }
  return { arquivos: arquivos.length, linhas, bytes, tokensEstimados: tokensEstimados(caracteres) };
}

const SEM_AREA = "outros";

/**
 * Soma por área. Um arquivo vale para UMA área: a primeira, na ordem declarada, cujo prefixo casa.
 * O que não casa com nenhuma vai para "outros", então nada some da conta.
 */
export function somarPorArea(arquivos: readonly Arquivo[], areas: readonly Area[]): Record<string, Totais> {
  const grupos = new Map<string, Arquivo[]>(areas.map((a) => [a.nome, []]));
  grupos.set(SEM_AREA, []);
  for (const arquivo of arquivos) {
    const area = areas.find((a) => a.prefixos.some((p) => arquivo.caminho.startsWith(p)));
    grupos.get(area?.nome ?? SEM_AREA)!.push(arquivo);
  }
  return Object.fromEntries([...grupos].map(([nome, lista]) => [nome, totaisDe(lista)]));
}

export type PesoDeLeitura = Totais & { ausentes: string[] };

/**
 * Peso do caminho de leitura de uma tarefa. Cada entrada é um arquivo, uma pasta (terminada em `/`) ou
 * um prefixo (terminado em `*`, ex.: `supabase/migrations/20261123*`). Cada arquivo conta uma vez só,
 * mesmo que duas entradas o alcancem. Entrada que não existe na árvore é listada em `ausentes`, em
 * vez de pesar zero em silêncio.
 */
export function pesoDeLeitura(arvore: readonly Arquivo[], caminhos: readonly string[]): PesoDeLeitura {
  const lidos = new Map<string, Arquivo>();
  const ausentes: string[] = [];
  for (const caminho of caminhos) {
    const prefixo = caminho.endsWith("*") ? caminho.slice(0, -1) : caminho.endsWith("/") ? caminho : null;
    const alcancados =
      prefixo !== null ? arvore.filter((a) => a.caminho.startsWith(prefixo)) : arvore.filter((a) => a.caminho === caminho);
    if (alcancados.length === 0) ausentes.push(caminho);
    for (const a of alcancados) lidos.set(a.caminho, a);
  }
  return { ...totaisDe([...lidos.values()]), ausentes };
}

export type TarefaTipica = {
  nome: string;
  descricao: string;
  /** O que se lê SEM mapa: a documentação e o código da área, sem saber onde olhar. */
  antes: readonly string[];
  /** O que se lê com o guia curto: o guia mais só o que ele manda ler. */
  depois: readonly string[];
};

export type ComparacaoDeLeitura = {
  antes: PesoDeLeitura;
  depois: PesoDeLeitura;
  /** Em %, sobre os tokens estimados; null quando o "antes" pesa zero. */
  reducaoPercentual: number | null;
};

export function compararLeitura(arvore: readonly Arquivo[], tarefa: TarefaTipica): ComparacaoDeLeitura {
  const antes = pesoDeLeitura(arvore, tarefa.antes);
  const depois = pesoDeLeitura(arvore, tarefa.depois);
  const reducaoPercentual =
    antes.tokensEstimados === 0 ? null : ((antes.tokensEstimados - depois.tokensEstimados) / antes.tokensEstimados) * 100;
  return { antes, depois, reducaoPercentual };
}

/** O guia curto tem no máximo {@link LIMITE_LINHAS_GUIA} linhas; acima disso deixa de ser curto. */
export function guiaDentroDoLimite(texto: string): { aprovado: boolean; linhas: number } {
  const linhas = contarLinhas(texto);
  return { aprovado: linhas <= LIMITE_LINHAS_GUIA, linhas };
}

export function maioresArquivos(arquivos: readonly Arquivo[], quantos: number): { caminho: string; linhas: number }[] {
  return arquivos
    .map((a) => ({ caminho: a.caminho, linhas: contarLinhas(a.conteudo) }))
    .sort((a, b) => b.linhas - a.linhas || a.caminho.localeCompare(b.caminho))
    .slice(0, quantos);
}
