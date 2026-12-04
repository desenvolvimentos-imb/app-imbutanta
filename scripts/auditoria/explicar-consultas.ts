// Plano de execução das consultas de cada tela no banco LOCAL (feature 009; contrato de medições, item 3).
//
//   npx tsx scripts/auditoria/explicar-consultas.ts                          # mostra o resumo (nada é gravado)
//   npx tsx scripts/auditoria/explicar-consultas.ts --saida <medicoes.json>  # acrescenta as medições a um arquivo já criado pelo medir-telas
//   npx tsx scripts/auditoria/explicar-consultas.ts --bruto                  # grava os detalhes em .auditoria-local/explicar-consultas.json
//   opções: --repeticoes N (padrão 5)
//
// Cada consulta de `lib/consultas-banco.ts` roda como o papel `authenticated` (ou `anon`), com a pessoa
// simulada do seed (membro, líder ou administrador), dentro de uma transação que SEMPRE termina em
// `rollback`. Por isso as regras de acesso por linha valem como valem para o usuário de verdade. Em cada
// consulta se registra: tempo de execução (mediana de N repetições), linhas lidas, varreduras completas por
// tabela e quantas vezes cada função rodou (as chamadas por linha das políticas aparecem aqui). Só o
// Supabase local: o `psqlLocal` recusa qualquer outro destino.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { psqlLocal, RAIZ, urlDoSupabaseLocal } from "./lib/banco-local";
import { gravarMedicoes } from "./lib/gravar";
import { medicaoDeRepeticoes, medicaoExata, type BaseDeMedicao, type Medicao } from "./lib/medicao";
import { mediana } from "./lib/estatistica";
import { CONSULTAS, type ConsultaDeTela } from "./lib/consultas-banco";
import {
  lerContagemDeFuncoes,
  lerContagemDeTabelas,
  resumirPlano,
  separarBlocos,
  somaDeChamadas,
  type ContagemDeFuncao,
  type ContagemDeTabela,
  type ResumoDoPlano,
} from "./lib/plano";
import { analisarPoliticas, comFuncaoPorLinha, type Funcao, type Politica, type PoliticaComFuncoes } from "./lib/politicas";
import { CONTAS } from "./lib/telas";

const LOUVOR = "22222222-2222-2222-2222-222222222201";
const BRUTO = path.join(RAIZ, ".auditoria-local", "explicar-consultas.json");

type Opcoes = { saida?: string; repeticoes: number; bruto: boolean };

function lerOpcoes(argv: string[]): Opcoes {
  const valor = (nome: string) => (argv.includes(nome) ? argv[argv.indexOf(nome) + 1] : undefined);
  return { saida: valor("--saida"), repeticoes: Number(valor("--repeticoes") ?? 5), bruto: argv.includes("--bruto") };
}

// --- Pessoas simuladas ---------------------------------------------------------------------------

function identificadores(): Record<keyof typeof CONTAS, string> {
  const emails = Object.values(CONTAS).map((c) => `'${c.email}'`).join(", ");
  const { saida } = psqlLocal(`select email, id from auth.users where email in (${emails});`);
  const porEmail = new Map(saida.trim().split("\n").filter(Boolean).map((l) => l.split("|") as [string, string]));
  return Object.fromEntries(
    Object.entries(CONTAS).map(([ator, conta]) => {
      const id = porEmail.get(conta.email);
      if (!id) throw new Error(`A conta ${conta.email} não existe no banco local. Rode \`supabase db reset\` e a massa fictícia.`);
      return [ator, id];
    }),
  ) as Record<keyof typeof CONTAS, string>;
}

// --- Uma consulta --------------------------------------------------------------------------------

type Resultado = {
  tela: string;
  nome: string;
  ator: ConsultaDeTela["ator"];
  tempos: number[];
  tempoMs: number;
  planejamentoMs: number;
  linhasLidas: number;
  varreduras: string[];
  tabelas: ContagemDeTabela[];
  funcoes: ContagemDeFuncao[];
};

function sqlDaConsulta(consulta: ConsultaDeTela, ids: Record<keyof typeof CONTAS, string>, repeticoes: number): string {
  const eu = consulta.ator === "anonimo" ? "" : ids[consulta.ator];
  const corpo = consulta.sql.replaceAll("{eu}", eu).replaceAll("{louvor}", LOUVOR).replace(/;\s*$/, "");
  const papel = consulta.ator === "anonimo" ? "anon" : "authenticated";
  const claims = JSON.stringify(consulta.ator === "anonimo" ? { role: "anon" } : { sub: eu, role: "authenticated" });
  const entrar = [`set local role ${papel};`];
  const explicar = `select '@@PLANO'; explain (analyze, buffers, format json) ${corpo};`;

  // A primeira repetição também lê as contagens da transação (varreduras e chamadas de função), com o
  // papel de volta a superusuário só para ler as visões; as demais só medem o tempo.
  return [
    "set track_functions = 'all';",
    "begin;",
    ...entrar,
    `select set_config('request.jwt.claims', '${claims}', true);`,
    `select set_config('request.jwt.claim.sub', '${eu}', true);`,
    `select set_config('request.jwt.claim.role', '${papel}', true);`,
    explicar,
    "reset role;",
    "select '@@TABELAS';",
    "select relname, seq_scan, seq_tup_read, idx_scan, idx_tup_fetch from pg_stat_xact_user_tables where seq_scan > 0 or idx_scan > 0 order by relname;",
    "select '@@FUNCOES';",
    "select funcname, calls from pg_stat_xact_user_functions where calls > 0 order by funcname;",
    ...Array.from({ length: Math.max(0, repeticoes - 1) }, () => [...entrar, explicar].join("\n")),
    "rollback;",
  ].join("\n");
}

function executar(consulta: ConsultaDeTela, ids: Record<keyof typeof CONTAS, string>, repeticoes: number): Resultado {
  let saida: string;
  try {
    ({ saida } = psqlLocal(sqlDaConsulta(consulta, ids, repeticoes)));
  } catch (erro) {
    throw new Error(`Consulta ${consulta.tela}/${consulta.nome} falhou:\n${erro instanceof Error ? erro.message : erro}`);
  }
  const blocos = separarBlocos(saida);
  const planos = blocos.filter((b) => b.nome === "PLANO").map((b) => resumirPlano(JSON.parse(b.texto)));
  if (planos.length !== repeticoes) throw new Error(`${consulta.tela}/${consulta.nome}: esperava ${repeticoes} planos e vieram ${planos.length}`);
  const primeiro: ResumoDoPlano = planos[0];
  const tabelas = lerContagemDeTabelas(blocos.find((b) => b.nome === "TABELAS")?.texto ?? "");
  const funcoes = lerContagemDeFuncoes(blocos.find((b) => b.nome === "FUNCOES")?.texto ?? "");
  const tempos = planos.map((p) => p.tempoMs);
  return {
    tela: consulta.tela,
    nome: consulta.nome,
    ator: consulta.ator,
    tempos,
    tempoMs: mediana(tempos),
    planejamentoMs: primeiro.planejamentoMs,
    linhasLidas: primeiro.linhasLidas,
    varreduras: primeiro.varreduras,
    tabelas,
    funcoes,
  };
}

// --- Políticas, chaves e tamanhos ----------------------------------------------------------------

function lerJson<T>(sql: string): T {
  const { saida } = psqlLocal(sql);
  const texto = saida.trim();
  return (texto === "" ? [] : JSON.parse(texto)) as T;
}

function funcoesDoBanco(): Record<string, Funcao> {
  const linhas = lerJson<{ nome: string; volatilidade: Funcao["volatilidade"]; definidor: boolean }[]>(
    `select coalesce(json_agg(json_build_object('nome', n.nspname || '.' || p.proname, 'volatilidade', p.provolatile::text, 'definidor', p.prosecdef)), '[]')
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'auth');`,
  );
  return Object.fromEntries(linhas.map((l) => [l.nome, { volatilidade: l.volatilidade, definidor: l.definidor }]));
}

function politicasDoBanco(): Politica[] {
  return lerJson<Politica[]>(
    `select coalesce(json_agg(json_build_object('schemaname', schemaname, 'tablename', tablename, 'policyname', policyname, 'cmd', cmd,
                                                 'qual', coalesce(qual, ''), 'with_check', coalesce(with_check, '')) order by schemaname, tablename, policyname), '[]')
       from pg_policies where schemaname in ('public', 'storage');`,
  );
}

type ChaveSemIndice = { tabela: string; coluna: string; restricao: string };

/** Chaves estrangeiras de uma coluna só, sem nenhum índice que comece por ela. */
function chavesSemIndice(): ChaveSemIndice[] {
  return lerJson<ChaveSemIndice[]>(
    `select coalesce(json_agg(json_build_object('tabela', t.tabela, 'coluna', t.coluna, 'restricao', t.restricao) order by t.tabela, t.coluna), '[]')
       from (select c.conrelid::regclass::text as tabela, a.attname as coluna, c.conname as restricao
               from pg_constraint c
               join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
              where c.contype = 'f' and c.connamespace = 'public'::regnamespace and array_length(c.conkey, 1) = 1
                and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])) t;`,
  );
}

type TamanhoDeTabela = { tabela: string; linhas: number; bytes: number };

function tamanhosDasTabelas(): TamanhoDeTabela[] {
  return lerJson<TamanhoDeTabela[]>(
    `select coalesce(json_agg(json_build_object('tabela', relname, 'linhas', n_live_tup, 'bytes', pg_total_relation_size(relid)) order by relname), '[]')
       from pg_stat_user_tables where schemaname = 'public';`,
  );
}

// --- Medições ------------------------------------------------------------------------------------

function medicoesDe(resultados: readonly Resultado[], politicas: readonly PoliticaComFuncoes[], semIndice: readonly ChaveSemIndice[], repeticoes: number): Medicao[] {
  const ambiente = "local";
  const base = (id: string, unidade: string): BaseDeMedicao => ({ id, area: "banco", unidade, ambiente });
  const medicoes: Medicao[] = [];
  for (const r of resultados) {
    const id = `banco.${r.tela}.${r.nome}`;
    medicoes.push(medicaoDeRepeticoes(base(`${id}.tempo`, "ms"), r.tempos, Math.min(repeticoes, 5)));
    medicoes.push(medicaoExata(base(`${id}.linhasLidas`, "linhas"), r.linhasLidas));
    medicoes.push(medicaoExata(base(`${id}.chamadasDeFuncao`, "chamadas"), somaDeChamadas(r.funcoes)));
    medicoes.push(medicaoExata(base(`${id}.varreduras`, "varreduras"), r.tabelas.reduce((total, t) => total + t.varreduras, 0)));
  }
  const tabelasVarridas = new Set(resultados.flatMap((r) => r.tabelas.filter((t) => t.varreduras > 0).map((t) => t.tabela)));
  medicoes.push(medicaoExata(base("banco.varreduras.tabelas", "tabelas"), tabelasVarridas.size));
  medicoes.push(medicaoExata(base("banco.politicas.funcaoPorLinha", "políticas"), comFuncaoPorLinha(politicas).length));
  medicoes.push(medicaoExata(base("banco.chavesSemIndice", "colunas"), semIndice.length));
  return medicoes;
}

// --- Apresentação --------------------------------------------------------------------------------

function mostrar(resultados: readonly Resultado[], politicas: readonly PoliticaComFuncoes[], semIndice: readonly ChaveSemIndice[], tamanhos: readonly TamanhoDeTabela[]): void {
  console.log("tela/consulta                              tempo(ms)  linhas  varred.  chamadas de função");
  for (const r of resultados) {
    const funcoes = r.funcoes.map((f) => `${f.funcao}×${f.chamadas}`).join(", ") || "-";
    const varreduras = r.tabelas.reduce((total, t) => total + t.varreduras, 0);
    console.log(`${`${r.tela}/${r.nome}`.padEnd(42)} ${r.tempoMs.toFixed(2).padStart(9)} ${String(r.linhasLidas).padStart(7)} ${String(varreduras).padStart(8)}  ${funcoes}`);
  }

  const grandes = new Map(tamanhos.map((t) => [t.tabela, t]));
  const varridas = new Map<string, number>();
  for (const r of resultados) for (const t of r.tabelas) if (t.varreduras > 0) varridas.set(t.tabela, (varridas.get(t.tabela) ?? 0) + t.varreduras);
  console.log("\nTabelas lidas por varredura completa (somando as consultas) e seu tamanho:");
  for (const [tabela, n] of [...varridas].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${tabela.padEnd(34)} ${String(n).padStart(4)} varreduras   ${String(grandes.get(tabela)?.linhas ?? "?").padStart(7)} linhas`);
  }

  const porLinha = comFuncaoPorLinha(politicas);
  console.log(`\nPolíticas com função chamada por linha: ${porLinha.length} de ${politicas.length}`);
  for (const p of porLinha) {
    const chamadas = p.chamadas.filter((c) => c.porLinha).map((c) => `${c.funcao}${c.comArgumentos ? "(coluna)" : "()"}`).join(", ");
    console.log(`  ${`${p.tablename}.${p.policyname}`.padEnd(48)} ${p.cmd.padEnd(7)} ${chamadas}`);
  }

  console.log(`\nChaves estrangeiras sem índice: ${semIndice.length}`);
  for (const c of semIndice) console.log(`  ${c.tabela}.${c.coluna}  (${c.restricao})`);
}

function principal(): void {
  const opcoes = lerOpcoes(process.argv.slice(2));
  urlDoSupabaseLocal(); // trava: só o Supabase LOCAL
  const ids = identificadores();

  const resultados = CONSULTAS.map((c) => executar(c, ids, opcoes.repeticoes));
  const politicas = analisarPoliticas(politicasDoBanco(), funcoesDoBanco());
  const semIndice = chavesSemIndice();
  const tamanhos = tamanhosDasTabelas();

  mostrar(resultados, politicas, semIndice, tamanhos);

  if (opcoes.bruto) {
    mkdirSync(path.dirname(BRUTO), { recursive: true });
    writeFileSync(BRUTO, `${JSON.stringify({ resultados, politicas, semIndice, tamanhos }, null, 2)}\n`);
    console.error(`\nDetalhes gravados em ${path.relative(RAIZ, BRUTO)}.`);
  }
  if (opcoes.saida) {
    const arquivo = path.resolve(RAIZ, opcoes.saida);
    if (!existsSync(arquivo)) throw new Error(`${opcoes.saida} ainda não existe: rode primeiro o medir-telas.ts --saida (ele cria o arquivo com o perfil).`);
    const medicoes = medicoesDe(resultados, politicas, semIndice, opcoes.repeticoes);
    gravarMedicoes(arquivo, medicoes);
    console.error(`${medicoes.length} medições de banco gravadas em ${opcoes.saida}.`);
  }
}

try {
  principal();
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
}
