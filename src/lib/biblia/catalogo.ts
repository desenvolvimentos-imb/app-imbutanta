// CATÁLOGO DA BÍBLIA (feature 030): livros canônicos (id estável, nome pt-BR, aliases, ordem) e a estrutura de cada versão
// (quais capítulos e quais números de versículo EXISTEM). Puro, sem banco e sem texto bíblico: o corpo do texto vive só nos
// arquivos estáticos de cada versão (contracts/conteudo-e-licencas.md). Serve ao servidor e ao navegador.
//
// Numeração: nunca se presume continuidade nem quantidades iguais entre versões. O que vale é o conjunto explícito de números
// de cada capítulo em cada versão (data-model.md §1).

export type LivroCanonico = {
  /** Identificador estável, usado em URL, banco e arquivos (`joao`, `1-samuel`). */
  id: string;
  nome: string;
  /** Aliases e abreviações usuais em pt-BR. Acentos e caixa são tolerados na análise; veja `AMBIGUOS`. */
  aliases: readonly string[];
  /** Ordem canônica, começando em 1. */
  ordem: number;
};

// Os aliases listados aqui são a lista FECHADA de grafias aceitas pelo reconhecimento (contrato de referências). Nomes inteiros
// sem acento (`Joao`, `Genesis`, `Exodo`, `Isaias`, `Corintios`, `Tessalonicenses`) saem da própria normalização de acentos.
const L = (id: string, nome: string, ...aliases: string[]): Omit<LivroCanonico, "ordem"> => ({ id, nome, aliases });

const LISTA: ReadonlyArray<Omit<LivroCanonico, "ordem">> = [
  L("genesis", "Gênesis", "Gn", "Gen"),
  L("exodo", "Êxodo", "Êx", "Ex", "Exo"),
  L("levitico", "Levítico", "Lv", "Lev"),
  L("numeros", "Números", "Nm", "Num"),
  L("deuteronomio", "Deuteronômio", "Dt", "Deut"),
  L("josue", "Josué", "Js", "Jos"),
  L("juizes", "Juízes", "Jz", "Juiz"),
  L("rute", "Rute", "Rt"),
  L("1-samuel", "1 Samuel", "1 Sm", "1 Sam"),
  L("2-samuel", "2 Samuel", "2 Sm", "2 Sam"),
  L("1-reis", "1 Reis", "1 Rs"),
  L("2-reis", "2 Reis", "2 Rs"),
  L("1-cronicas", "1 Crônicas", "1 Cr", "1 Cron"),
  L("2-cronicas", "2 Crônicas", "2 Cr", "2 Cron"),
  L("esdras", "Esdras", "Ed", "Esd"),
  L("neemias", "Neemias", "Ne"),
  L("ester", "Ester", "Et", "Est"),
  L("job", "Jó", "Jó", "Job"), // "Jó" só com acento: sem acento, "Jo" é João (ver `EXATOS`)
  L("salmos", "Salmos", "Sl", "Salmo"),
  L("proverbios", "Provérbios", "Pv", "Pr", "Prov"),
  L("eclesiastes", "Eclesiastes", "Ec", "Ecl"),
  L("cantares", "Cantares", "Ct", "Cantares de Salomão", "Cântico dos Cânticos", "Cantico dos Canticos"),
  L("isaias", "Isaías", "Is", "Isa"),
  L("jeremias", "Jeremias", "Jr", "Jer"),
  L("lamentacoes", "Lamentações", "Lm", "Lam"),
  L("ezequiel", "Ezequiel", "Ez", "Ezeq"),
  L("daniel", "Daniel", "Dn", "Dan"),
  L("oseias", "Oséias", "Os", "Ose", "Oseias"),
  L("joel", "Joel", "Jl"),
  L("amos", "Amós", "Am"),
  L("obadias", "Obadias", "Ob", "Abdias"),
  L("jonas", "Jonas", "Jn"),
  L("miqueias", "Miquéias", "Mq", "Miq"),
  L("naum", "Naum", "Na", "Nau"),
  L("habacuque", "Habacuque", "Hc", "Hab"),
  L("sofonias", "Sofonias", "Sf", "Sof"),
  L("ageu", "Ageu", "Ag"),
  L("zacarias", "Zacarias", "Zc", "Zac"),
  L("malaquias", "Malaquias", "Ml", "Mal"),
  L("mateus", "Mateus", "Mt", "Mat"),
  L("marcos", "Marcos", "Mc", "Mar"),
  L("lucas", "Lucas", "Lc", "Luc"),
  L("joao", "João", "Jo"),
  L("atos", "Atos", "At", "Atos dos Apóstolos"),
  L("romanos", "Romanos", "Rm", "Rom"),
  L("1-corintios", "1 Coríntios", "1 Co", "1 Cor"),
  L("2-corintios", "2 Coríntios", "2 Co", "2 Cor"),
  L("galatas", "Gálatas", "Gl", "Gal"),
  L("efesios", "Efésios", "Ef", "Efe"),
  L("filipenses", "Filipenses", "Fp", "Fil"),
  L("colossenses", "Colossenses", "Cl", "Col"),
  L("1-tessalonicenses", "1 Tessalonicenses", "1 Ts", "1 Tes"),
  L("2-tessalonicenses", "2 Tessalonicenses", "2 Ts", "2 Tes"),
  L("1-timoteo", "1 Timóteo", "1 Tm", "1 Tim"),
  L("2-timoteo", "2 Timóteo", "2 Tm", "2 Tim"),
  L("tito", "Tito", "Tt"),
  L("filemom", "Filemom", "Fm", "Filemon"),
  L("hebreus", "Hebreus", "Hb", "Heb"),
  L("tiago", "Tiago", "Tg", "Tia"),
  L("1-pedro", "1 Pedro", "1 Pe", "1 Ped"),
  L("2-pedro", "2 Pedro", "2 Pe", "2 Ped"),
  L("1-joao", "1 João", "1 Jo"),
  L("2-joao", "2 João", "2 Jo"),
  L("3-joao", "3 João", "3 Jo"),
  L("judas", "Judas", "Jd", "Jud"),
  L("apocalipse", "Apocalipse", "Ap", "Apoc"),
];

export const LIVROS: readonly LivroCanonico[] = LISTA.map((l, i) => ({ ...l, ordem: i + 1 }));

const POR_ID = new Map(LIVROS.map((l) => [l.id, l]));
export const livroPorId = (id: string): LivroCanonico | undefined => POR_ID.get(id);
export const nomeDoLivro = (id: string): string => POR_ID.get(id)?.nome ?? id;

/**
 * Abreviações que coincidem com palavras comuns do português ("os", "na", "mal", "at", "ex"): só valem quando a primeira letra
 * está em MAIÚSCULA no texto original. Sem isso, "os 2 casos" viraria link para Oséias 2.
 */
export const AMBIGUOS: ReadonlySet<string> = new Set(["os", "na", "mal", "at", "ex", "et"]);

/** Alias em que o ACENTO importa: "Jó" é o livro de Jó; "Jo" (sem acento) é João. */
export const EXATOS: ReadonlySet<string> = new Set(["jó"]);

// ─── Estrutura das versões ───────────────────────────────────────────────────────────────────────────────────────────

export type CapituloEstrutura = {
  capitulo: number;
  /** Números de versículo que existem nesta versão, em ordem crescente e sem repetição (pode haver lacunas). */
  numeros: readonly number[];
};
export type LivroEstrutura = { livro: string; capitulos: readonly CapituloEstrutura[] };
export type EstruturaVersao = { versao: string; livros: readonly LivroEstrutura[] };

/** Consulta sobre as versões publicadas: o parser e a resolução validam sempre contra isto, nunca contra constantes aproximadas. */
export type Catalogo = {
  versoes: readonly string[];
  /** `undefined` se a versão não existe; `[]` nunca ocorre (capítulo existente tem ao menos um número). */
  numeros(versao: string, livro: string, capitulo: number): readonly number[] | undefined;
  /** Capítulos existentes do livro na versão, em ordem. */
  capitulos(versao: string, livro: string): readonly number[];
  /** O livro existe em alguma versão publicada? */
  livroExiste(livro: string): boolean;
  /** Existe ao menos um dos números pedidos em ALGUMA versão publicada? `fim` ausente com `inicio` ausente = capítulo inteiro. */
  existeEmAlguma(livro: string, capitulo: number, inicio?: number, fim?: number): boolean;
};

export function criarCatalogo(estruturas: readonly EstruturaVersao[]): Catalogo {
  const mapa = new Map<string, Map<string, Map<number, readonly number[]>>>();
  for (const e of estruturas) {
    const livros = new Map<string, Map<number, readonly number[]>>();
    for (const l of e.livros) {
      livros.set(l.livro, new Map(l.capitulos.map((c) => [c.capitulo, c.numeros])));
    }
    mapa.set(e.versao, livros);
  }
  const versoes = [...mapa.keys()];

  const numeros = (versao: string, livro: string, capitulo: number) => mapa.get(versao)?.get(livro)?.get(capitulo);
  return {
    versoes,
    numeros,
    capitulos: (versao, livro) => [...(mapa.get(versao)?.get(livro)?.keys() ?? [])].sort((a, b) => a - b),
    livroExiste: (livro) => versoes.some((v) => mapa.get(v)?.has(livro)),
    existeEmAlguma: (livro, capitulo, inicio, fim) =>
      versoes.some((v) => {
        const n = numeros(v, livro, capitulo);
        if (!n) return false;
        if (inicio === undefined) return true;
        const topo = fim ?? inicio;
        return n.some((x) => x >= inicio && x <= topo);
      }),
  };
}
