// FIXTURES FICTÍCIAS da Bíblia (feature 030). Nenhum texto bíblico real: todo versículo é a frase inventada
// "Texto fictício <versão> <livro> <capítulo>.<número> criado para testar a leitura." (marcador exigido por `biblia-licencas.test.ts`).
// As versões `teste-a` e `teste-b` NÃO são traduções publicadas. Os NOMES e abreviações dos livros vêm do catálogo do app (são
// nomes, não texto); a numeração é inventada e propositalmente DIVERGENTE entre as duas versões.
import { criarCatalogo, type EstruturaVersao } from "@/lib/biblia/catalogo";
import type { CapituloJson, Indice, Manifesto } from "@/lib/biblia/validacao";

export const MARCADOR_FICTICIO = "Texto fictício";

const faixa = (de: number, ate: number, ...fora: number[]) =>
  Array.from({ length: ate - de + 1 }, (_, i) => de + i).filter((n) => !fora.includes(n));

export const ESTRUTURA_TESTE_A: EstruturaVersao = {
  versao: "teste-a",
  livros: [
    { livro: "genesis", capitulos: [{ capitulo: 1, numeros: faixa(1, 31) }] },
    { livro: "salmos", capitulos: [{ capitulo: 23, numeros: faixa(1, 6) }] },
    { livro: "isaias", capitulos: [{ capitulo: 53, numeros: faixa(1, 12) }] },
    { livro: "mateus", capitulos: [{ capitulo: 5, numeros: faixa(1, 48) }] },
    { livro: "marcos", capitulos: [{ capitulo: 2, numeros: faixa(1, 28) }] },
    {
      livro: "joao",
      capitulos: [
        { capitulo: 1, numeros: faixa(1, 5) },
        { capitulo: 3, numeros: faixa(1, 21) },
      ],
    },
    {
      livro: "romanos",
      capitulos: [
        { capitulo: 8, numeros: faixa(1, 39) },
        { capitulo: 12, numeros: faixa(1, 21) },
      ],
    },
    { livro: "1-joao", capitulos: [{ capitulo: 3, numeros: faixa(1, 24) }] },
  ],
};

/** Divergências de propósito: João 3 sem o número 16 e sem o 21; Mateus 5 com 47; Salmos 23 ausente. */
export const ESTRUTURA_TESTE_B: EstruturaVersao = {
  versao: "teste-b",
  livros: [
    { livro: "genesis", capitulos: [{ capitulo: 1, numeros: faixa(1, 31) }] },
    { livro: "isaias", capitulos: [{ capitulo: 53, numeros: faixa(1, 12) }] },
    { livro: "mateus", capitulos: [{ capitulo: 5, numeros: faixa(1, 47) }] },
    { livro: "marcos", capitulos: [{ capitulo: 2, numeros: faixa(1, 28) }] },
    {
      livro: "joao",
      capitulos: [
        { capitulo: 1, numeros: faixa(1, 5) },
        { capitulo: 3, numeros: faixa(1, 20, 16) },
      ],
    },
    { livro: "romanos", capitulos: [{ capitulo: 8, numeros: faixa(1, 39) }, { capitulo: 12, numeros: faixa(1, 21) }] },
    { livro: "1-joao", capitulos: [{ capitulo: 3, numeros: faixa(1, 24) }] },
  ],
};

/** Terceira versão só por dados (teste de extensibilidade, FR-018). */
export const ESTRUTURA_TESTE_C: EstruturaVersao = {
  versao: "teste-c",
  livros: [{ livro: "joao", capitulos: [{ capitulo: 3, numeros: faixa(1, 10) }] }],
};

export const CATALOGO_TESTE = criarCatalogo([ESTRUTURA_TESTE_A, ESTRUTURA_TESTE_B]);

export const REVISAO_TESTE = "teste-1";

/** Capítulo do pacote fictício; `teste-b` João 3.17 tem dois segmentos ("a" e "b") do mesmo número. */
export function capituloFicticio(estrutura: EstruturaVersao, livro: string, capitulo: number): CapituloJson | undefined {
  const numeros = estrutura.livros.find((l) => l.livro === livro)?.capitulos.find((c) => c.capitulo === capitulo)?.numeros;
  if (!numeros) return undefined;
  const unidades: CapituloJson["unidades"] = [];
  for (const numero of numeros) {
    const texto = (seg?: string) =>
      `${MARCADOR_FICTICIO} ${estrutura.versao} ${livro} ${capitulo}.${numero}${seg ?? ""} criado para testar a leitura.`;
    if (estrutura.versao === "teste-b" && livro === "joao" && capitulo === 3 && numero === 17) {
      unidades.push({ numero, segmento: "a", texto: texto("a") }, { numero, segmento: "b", texto: texto("b") });
    } else {
      unidades.push({ numero, texto: texto() });
    }
  }
  return { versao: estrutura.versao, revisao: REVISAO_TESTE, livro, capitulo, unidades };
}

export const indiceFicticio = (e: EstruturaVersao): Indice => ({
  esquema: 1,
  versao: e.versao,
  revisao: REVISAO_TESTE,
  livros: e.livros.map((l) => ({ livro: l.livro, capitulos: l.capitulos.map((c) => ({ capitulo: c.capitulo, numeros: [...c.numeros] })) })),
});

/** Manifesto fictício completo (campos de licença, fonte, data e atribuição inventados); `arquivos` é preenchido pelo teste. */
export const manifestoFicticioBase = (versao: string): Omit<Manifesto, "arquivos" | "bytes_totais"> => ({
  esquema: 1,
  versao,
  nome: `Versão de mentira ${versao}`,
  edicao: "Edição inventada para testes",
  variante: "fictícia",
  revisao: REVISAO_TESTE,
  licenca: "Licença fictícia de teste",
  fonte: "Gerada por tests/fixtures/biblia",
  evidencias: ["Nenhuma: fixture original sem relação com tradução real"],
  verificado_em: "2026-12-19",
  atribuicao: "Texto fictício criado para os testes do app; não é uma tradução publicada.",
  alteracoes: ["Nenhuma"],
  indice: `${versao}/${REVISAO_TESTE}/indice.json`,
});
