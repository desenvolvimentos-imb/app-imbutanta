// Gera, a partir de `dados-locais/biblia/blivre-2018-tr.estrutura.json` (saída do importador; só números), dois arquivos versionados SEM texto bíblico:
//   src/lib/biblia/estrutura-blivre.ts                          estrutura compacta (versículos por capítulo) usada pelo catálogo do app
//   supabase/migrations/20261219120010_biblia_blivre_catalogo.sql  publica a revisão no catálogo do banco
//   npx tsx scripts/biblia/gerar-catalogo-blivre.ts
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { BLIVRE_CATALOGO } from "../../src/lib/biblia/blivre";

const RAIZ = resolve(__dirname, "../..");
const estrutura = JSON.parse(readFileSync(resolve(RAIZ, "dados-locais/biblia/blivre-2018-tr.estrutura.json"), "utf8")) as {
  esquema: 1;
  livros: { livro: string; capitulos: { capitulo: number; numeros: number[] }[] }[];
};
for (const l of estrutura.livros) for (const c of l.capitulos) if (c.numeros.some((n, i) => n !== i + 1)) throw new Error(`${l.livro} ${c.capitulo}: numeração não contígua`);

const contagens = estrutura.livros.map((l) => `  ["${l.livro}", [${l.capitulos.map((c) => c.numeros.length).join(", ")}]],`).join("\n");
writeFileSync(
  resolve(RAIZ, "src/lib/biblia/estrutura-blivre.ts"),
  `// GERADO por scripts/biblia/gerar-catalogo-blivre.ts — não editar. Estrutura da BLIVRE TR (release 2018.2.0): para cada livro, o número de versículos de cada
// capítulo (numeração contígua de 1 a n, conferida na geração). Só números; nenhum texto bíblico.
import type { EstruturaVersao } from "./catalogo";
import { BLIVRE_VERSAO } from "./blivre";

const CONTAGENS: readonly (readonly [string, readonly number[]])[] = [
${contagens}
];

export const ESTRUTURA_BLIVRE: EstruturaVersao = {
  versao: BLIVRE_VERSAO,
  livros: CONTAGENS.map(([livro, versiculos]) => ({
    livro,
    capitulos: versiculos.map((n, i) => ({ capitulo: i + 1, numeros: Array.from({ length: n }, (_, k) => k + 1) })),
  })),
};
`,
);

const q = (t: string) => `'${t.replaceAll("'", "''")}'`;
const c = BLIVRE_CATALOGO;
writeFileSync(
  resolve(RAIZ, "supabase/migrations/20261219120010_biblia_blivre_catalogo.sql"),
  `-- GERADO por scripts/biblia/gerar-catalogo-blivre.ts — feature 030, ADR 0043. Publica no catálogo a BLIVRE TR (Bíblia Livre, release 2018.2.0), licença CC BY 3.0 BR.
-- Só metadados e estrutura (números de capítulos e versículos): NENHUM texto bíblico. O texto é importado à parte, no banco local, por
-- scripts/biblia/importar-supabase.ts (digest fixado; o texto não vai ao Git). Sem texto importado, biblia_ler_capitulo responde versao_indisponivel.
-- Crédito (atribuicao) preserva nome, título, autores, fonte, URI e licença exigidos pela CC BY 3.0 BR e informa a adaptação VPL → banco.
insert into public.biblia_catalogos (versao, revisao, nome, edicao, variante, licenca, fonte, verificado_em, atribuicao, estrutura, publicada)
values (${q(c.versao)}, ${q(c.revisao)}, ${q(c.nome)}, ${q(c.edicao)}, ${q(c.variante)}, ${q(c.licenca)}, ${q(c.fonte)}, ${q(c.verificado_em)}, ${q(c.atribuicao)},
  ${q(JSON.stringify(estrutura))}::jsonb, true);
`,
);
console.log("gerados: estrutura-blivre.ts e a migração 20261219120010");
