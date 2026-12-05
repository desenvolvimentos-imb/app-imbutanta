// Gera a tabela `paises_telefone` (migração) e a massa de exemplos para o pgTAP 118 a partir dos metadados de
// `libphonenumber-js` (ADR 0022). Os arquivos gerados são VERSIONADOS e NÃO são editados à mão; este script NÃO roda em CI.
//
// Como regenerar (precisa do Supabase local ligado, só para conferir as expressões no Postgres):
//   npx tsx scripts/telefone/gerar-paises.ts
//
// Por que conferir no Postgres: os padrões da biblioteca são expressões regulares de JavaScript e o Postgres usa outra
// sintaxe. Se algum padrão não for aceito, o script FALHA em vez de gerar uma migração que não funciona.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { getCountries, getExampleNumber } from "libphonenumber-js/max";
import exemplos from "libphonenumber-js/examples.mobile.json";
import metadados from "libphonenumber-js/metadata.max.json";

const RAIZ = resolve(import.meta.dirname, "../..");
const MIGRACAO = resolve(RAIZ, "supabase/migrations/20261206120002_paises_telefone.sql");
const EXEMPLOS = resolve(RAIZ, "supabase/tests/fixtures/telefones_exemplos.inc");
const CONTEINER_DB = "supabase_db_app-imbutanta";

type Tipo = [string, number[]?] | 0;
type EntradaPais = [string, string | 0, string, number[], unknown, ...unknown[]];

type Linha = {
  iso: string;
  ddi: string;
  padraoNumero: string;
  tamanhos: number[];
  padraoCelular: string | null;
  tamanhosCelular: number[] | null;
};

const paises = (metadados as unknown as { countries: Record<string, EntradaPais> }).countries;

const linhas: Linha[] = [];
for (const iso of getCountries().sort()) {
  const e = paises[iso];
  if (!e) throw new Error(`Sem metadados para ${iso}`);
  const tipos = e[11] as Tipo[] | undefined;
  const fixo = tipos?.[0] || null;
  const celular = tipos?.[1] || null;
  // O país "distingue" celular de fixo quando o padrão de celular existe e é diferente do de fixo.
  const distingue = celular !== null && (!fixo || fixo[0] !== celular[0]);
  linhas.push({
    iso,
    ddi: e[0],
    padraoNumero: e[2],
    tamanhos: e[3],
    padraoCelular: distingue && celular ? celular[0] : null,
    tamanhosCelular: distingue && celular?.[1] ? celular[1] : null,
  });
}

// ---- Confere cada padrão no Postgres -------------------------------------------------------------------------------
const padroes = [...new Set(linhas.flatMap((l) => [l.padraoNumero, l.padraoCelular].filter((p): p is string => !!p)))];
const conferencia = padroes.map((p) => `select '' ~ '^(?:${p.replace(/'/g, "''")})$';`).join("\n");
try {
  execFileSync("docker", ["exec", "-i", CONTEINER_DB, "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-q", "-o", "/dev/null"], {
    input: conferencia,
    stdio: ["pipe", "inherit", "inherit"],
  });
} catch {
  throw new Error("Algum padrão de telefone não é aceito pelo Postgres (ou o Supabase local está desligado). Veja a mensagem acima.");
}

const sql = (t: string) => `'${t.replace(/'/g, "''")}'`;
const arranjo = (a: number[] | null) => (a ? `array[${a.join(", ")}]` : "null");

let saida = `-- Tabela de países para validar telefones (specs/013-cadastro-completo-perfil, ADR 0022).
-- ARQUIVO GERADO por scripts/telefone/gerar-paises.ts a partir de libphonenumber-js: NÃO editar à mão. Para atualizar,
-- regenere e crie uma NOVA migração (nunca se edita uma migração aplicada).
--
-- Sem dado pessoal. Sem permissão para anon e authenticated: só as funções de validação a leem.

create table public.paises_telefone (
  iso               text primary key check (iso ~ '^[A-Z]{2}$'),
  ddi               text not null check (ddi ~ '^[0-9]{1,3}$'),
  padrao_numero     text not null,
  tamanhos          int[] not null,
  padrao_celular    text,
  tamanhos_celular  int[],
  distingue_celular boolean generated always as (padrao_celular is not null) stored
);

comment on table public.paises_telefone is
  'Países e regras de telefone (gerada de libphonenumber-js). O código do país (ddi) NÃO é único: vários países usam 1, 7, 44.';
comment on column public.paises_telefone.padrao_celular is
  'Expressão (sintaxe do Postgres) que o número nacional de celular deve casar; nulo quando o país não distingue celular de fixo.';

create index paises_telefone_ddi_idx on public.paises_telefone (ddi);

alter table public.paises_telefone enable row level security;
revoke all on public.paises_telefone from anon, authenticated;

insert into public.paises_telefone (iso, ddi, padrao_numero, tamanhos, padrao_celular, tamanhos_celular) values
`;
saida += linhas
  .map((l) => `  (${sql(l.iso)}, ${sql(l.ddi)}, ${sql(l.padraoNumero)}, ${arranjo(l.tamanhos)}, ${l.padraoCelular ? sql(l.padraoCelular) : "null"}, ${arranjo(l.tamanhosCelular)})`)
  .join(",\n");
saida += ";\n";
writeFileSync(MIGRACAO, saida);

// ---- Exemplos para o pgTAP 118 ---------------------------------------------------------------------------------------
let inc = `-- Celular de exemplo de cada país (da biblioteca libphonenumber-js). ARQUIVO GERADO por scripts/telefone/gerar-paises.ts.
-- Incluído por \`\\ir fixtures/telefones_exemplos.inc\` dentro de um teste pgTAP. Números fictícios de exemplo da biblioteca.
-- Extensão .inc: o \`supabase test db\` não deve executá-lo como teste.
create temp table exemplos_celular (iso text primary key, ddi text not null, e164 text not null, distingue boolean not null);
insert into exemplos_celular (iso, ddi, e164, distingue) values
`;
const exemploLinhas: string[] = [];
for (const l of linhas) {
  const n = getExampleNumber(l.iso as never, exemplos as never);
  if (!n) continue;
  exemploLinhas.push(`  (${sql(l.iso)}, ${sql(l.ddi)}, ${sql(n.number)}, ${l.padraoCelular ? "true" : "false"})`);
}
inc += exemploLinhas.join(",\n") + ";\n";
writeFileSync(EXEMPLOS, inc);

console.log(`Países: ${linhas.length}; exemplos: ${exemploLinhas.length}; padrões conferidos no Postgres: ${padroes.length}`);
console.log(`Escrito: ${MIGRACAO}\nEscrito: ${EXEMPLOS}`);
