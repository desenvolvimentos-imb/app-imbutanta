// T004 (006): TESTE DE EQUIVALÊNCIA com a 005 ("fotografia").
//
// A feature 006 mexe no núcleo testado da 005 (o motor passa a ler a classificação das regras e a
// aceitar vários limites por função). Para garantir que, com as regras PADRÃO, nada do que a 005 fazia
// mudou, este teste compara a saída do motor com uma "fotografia" gravada ANTES da mudança:
//   - `referencia-005/hashes.json`: um hash SHA-256 por semente (300) e por cenário nomeado;
//   - `referencia-005/amostras.json`: a saída completa de algumas sementes e de todos os cenários
//     nomeados, só para diagnóstico (mostra onde a saída atual difere);
//   - `referencia-005/textos-regras.json`: o texto em português das 12 regras padrão.
// A saída fotografada é: gerar, validarPedido, verificar, conferência e relatório (sobre as escalas
// depois da geração). Só dados FICTÍCIOS (repositório público).
//
// Para (re)gravar a fotografia — só com o motor da 005 intacto:
//   GRAVAR_REFERENCIA_005=1 npm test -- equivalencia
// A 036 fez a função PRINCIPAL vir antes da secundária, que a 005 tratava como iguais. Por isso os cenários são comparados com
// todas as aptidões como principais: é a prova de que só essa preferência mudou (ela é testada em `funcao-principal.test.ts`).
//
// Se este teste falhar depois de mexer no motor, o ajuste do motor está errado: corrija o motor,
// nunca a referência.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { montarConferencia } from "@/lib/louvor/conferencia";
import { ErroGeracao, gerar } from "@/lib/louvor/gerar";
import { validarPedido } from "@/lib/louvor/pedido";
import { REGRAS_PADRAO_LOUVOR } from "@/lib/louvor/regras-padrao";
import { descreverRegra } from "@/lib/louvor/regras";
import { montarRelatorio } from "@/lib/louvor/relatorio";
import type { DadosLouvor, EscalaDoMes } from "@/lib/louvor/tipos";
import { verificar } from "@/lib/louvor/verificar";
import { type Cenario, cenarioAleatorio, criarCenario, criarSorteio, type PessoaFabrica } from "./fabrica";

const PASTA = join(process.cwd(), "tests", "unit", "louvor", "referencia-005");
const GRAVAR = process.env.GRAVAR_REFERENCIA_005 === "1";
const SEMENTES = 300;
const SEMENTES_COM_AMOSTRA = [1, 7, 42, 150, 300];
const TEMPO_MAXIMO = 120_000;

// ===== Fotografia =====

/** JSON canônico: chaves em ordem alfabética em todos os níveis (a ordem das listas é preservada). */
function canonico(valor: unknown): string {
  const ordenar = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(ordenar);
    if (v && typeof v === "object") {
      return Object.fromEntries(
        Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, x]) => [k, ordenar(x)]),
      );
    }
    return v;
  };
  return comTextosAntigos(JSON.stringify(ordenar(valor)));
}

// O que a 037 mudou de propósito, desfeito só para a comparação: dois textos que não faziam mais sentido (a tela de conferência deixou de existir, e a
// frase da família saía "porque por outras regras do mês").
const TEXTOS_DA_037: [novo: string, antigo: string][] = [
  ["outras regras do mês impediram", "outras regras do mês impediram (veja a conferência)"],
  ["as outras regras do mês não permitiram", "por outras regras do mês"],
];
const comTextosAntigos = (json: string) => TEXTOS_DA_037.reduce((t, [novo, antigo]) => t.replaceAll(novo, antigo), json);

/** A 037 aceita menos ministros que datas: a fotografia destes dois cenários trazia um erro que não existe mais (o resto é comparado inteiro). */
const COM_MENOS_MINISTROS_QUE_DATAS = ["nomeado-uma-funcao-por-culto-e-excecao-de-acumulo", "nomeado-ministros-definidos"];

const hash = (texto: string) => createHash("sha256").update(texto).digest("hex");

/** Retrato em que as escalas das datas geradas são as GERADAS (substituem os rascunhos). */
function comResultado(dados: DadosLouvor, datasDoPedido: string[], resultado: ReturnType<typeof gerar>): DadosLouvor {
  const geradas: EscalaDoMes[] = resultado.escalas.map((e, i) => ({
    id: `gerada-${i}`, data: e.data, situacao: "rascunho", vagas: e.vagas,
  }));
  const geradasNasDatas = new Set(geradas.map((e) => e.data));
  const mantidas = dados.escalas.filter(
    (e) => !(datasDoPedido.includes(e.data) && (e.situacao === "rascunho" || geradasNasDatas.has(e.data))),
  );
  return { ...dados, escalas: [...mantidas, ...geradas] };
}

const todasPrincipais = (c: Cenario): Cenario => ({
  ...c,
  dados: { ...c.dados, pessoas: c.dados.pessoas.map((p) => ({ ...p, aptidoes: p.aptidoes.map((a) => ({ ...a, tipo: "principal" as const })) })) },
});

function fotografar(original: Cenario): unknown {
  const c = todasPrincipais(original);
  const validacao = validarPedido(c.dados, c.pedido);
  let resultado: ReturnType<typeof gerar>;
  try {
    // Uma tentativa só: a 037 monta o mês várias vezes e fica com o melhor, o que muda o resultado de propósito (`varias-tentativas.test.ts`).
    resultado = gerar(c.dados, c.pedido, { tentativas: 1 });
  } catch (e) {
    if (e instanceof ErroGeracao) return { validacao, erro: e.message };
    throw e;
  }
  const depois = comResultado(c.dados, c.pedido.datas, resultado);
  return {
    validacao,
    resultado,
    verificacaoAntes: verificar(c.dados),
    verificacao: verificar(depois),
    conferencia: montarConferencia(depois),
    relatorio: montarRelatorio(depois),
  };
}

// ===== Cenários nomeados (um por regra padrão e um por conflito) =====

/** 14 pessoas fictícias com aptidões variadas; cada cenário nomeado ajusta só o que importa. */
function populacao(): PessoaFabrica[] {
  const p = (n: number, sexo: "masculino" | "feminino", aptidoes: PessoaFabrica["aptidoes"], extra: Partial<PessoaFabrica> = {}): PessoaFabrica =>
    ({ nome: `Pessoa ${String(n).padStart(2, "0")}`, sexo, aptidoes, ...extra });
  return [
    p(1, "feminino", ["Vocal", "Ministro de Louvor"]),
    p(2, "feminino", ["Vocal"]),
    p(3, "feminino", ["Vocal", "Áudio"]),
    p(4, "masculino", ["Vocal", "Ministro de Louvor"]),
    p(5, "masculino", ["Vocal", "Guitarra"]),
    p(6, "feminino", ["Vocal 3", "Áudio"]),
    p(7, "masculino", ["Áudio"]),
    p(8, "feminino", ["Teclado"]),
    p(9, "masculino", ["Bateria"]),
    p(10, "masculino", ["Baixo", "Violão"]),
    p(11, "feminino", ["Guitarra", "Violão"]),
    p(12, "masculino", ["Teclado", "Áudio"]),
    p(13, "feminino", ["Vocal", "Vocal 3"]),
    p(14, "masculino", ["Ministro de Louvor", "Vocal"]),
  ];
}

const NOMEADOS: { nome: string; criar: () => Cenario }[] = [
  { nome: "base", criar: () => criarCenario({ pessoas: populacao() }) },
  { nome: "elegibilidade-sem-resposta-e-indisponivel", criar: () => criarCenario({
    pessoas: populacao().map((p, i) => (i % 4 === 0 ? { ...p, semResposta: true } : i % 4 === 1 ? { ...p, indisponivel: ["2026-11-08", "2026-11-15"] } : p)),
  }) },
  { nome: "composicao-vocal-sem-homem", criar: () => criarCenario({
    pessoas: populacao().map((p) => (p.sexo === "masculino" && (p.aptidoes as string[]).includes("Vocal") ? { ...p, aptidoes: (p.aptidoes as string[]).filter((a) => a !== "Vocal" && a !== "Ministro de Louvor") } : p)),
  }) },
  { nome: "vocal-3-limite-por-mes", criar: () => criarCenario({
    pessoas: populacao(),
    escalasExistentes: [{ data: "2026-11-01", vagas: [{ funcao: "Vocal 3", rotulo: "Vocal 3", pessoa: "Pessoa 06" }] }],
  }) },
  { nome: "uma-funcao-por-culto-e-excecao-de-acumulo", criar: () => criarCenario({
    pessoas: populacao().map((p) => (p.nome === "Pessoa 04" ? { ...p, aptidoes: ["Vocal", "Ministro de Louvor", "Guitarra"] } : p)),
    excecoesAcumulo: [["Pessoa 04", "Ministro de Louvor", "Guitarra"]],
    ministros: [{ pessoa: "Pessoa 04", data: "2026-11-08" }],
  }) },
  { nome: "dependencia-entre-pessoas", criar: () => criarCenario({
    pessoas: populacao().map((p) => (p.nome === "Pessoa 07" ? { ...p, disponivel: ["2026-11-08", "2026-11-22"] } : p)),
    dependencias: [["Pessoa 07", "Pessoa 12"]],
  }) },
  { nome: "limite-mensal-acima-de-duas", criar: () => criarCenario({
    pessoas: populacao().filter((p) => ["Pessoa 01", "Pessoa 02", "Pessoa 04", "Pessoa 08", "Pessoa 09", "Pessoa 10", "Pessoa 11", "Pessoa 07"].includes(p.nome)),
    escalasExistentes: [
      { data: "2026-11-01", vagas: [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 09" }] },
      { data: "2026-11-02", vagas: [{ funcao: "Bateria", rotulo: "Bateria", pessoa: "Pessoa 09" }] },
    ],
  }) },
  { nome: "equilibrio-entre-aptos", criar: () => criarCenario({
    pessoas: populacao(),
    escalasExistentes: [{ data: "2026-11-01", vagas: [{ funcao: "Teclado", rotulo: "Teclado", pessoa: "Pessoa 08" }, { funcao: "Guitarra", rotulo: "Guitarra", pessoa: "Pessoa 11" }] }],
  }) },
  { nome: "audio-duas-pessoas-e-so-uma", criar: () => criarCenario({
    pessoas: populacao().map((p) => ((p.aptidoes as string[]).includes("Áudio") && !["Pessoa 07"].includes(p.nome) ? { ...p, aptidoes: (p.aptidoes as string[]).filter((a) => a !== "Áudio") } : p)),
  }) },
  { nome: "instrumento-antes-do-audio", criar: () => criarCenario({
    pessoas: populacao().filter((p) => !["Pessoa 03", "Pessoa 07"].includes(p.nome)),
  }) },
  { nome: "dependente-no-audio", criar: () => criarCenario({
    pessoas: populacao(),
    dependencias: [["Pessoa 12", "Pessoa 09"]],
  }) },
  { nome: "afinidade-familiar", criar: () => criarCenario({
    pessoas: populacao(),
    grupos: [{ nome: "Família Exemplo", integrantes: ["Pessoa 02", "Pessoa 08", "Pessoa 10"] }],
  }) },
  { nome: "restricoes-do-mes", criar: () => criarCenario({
    pessoas: populacao(),
    restricoes: [
      { tipo: "funcao_proibida", pessoa: "Pessoa 01", funcao: "Ministro de Louvor" },
      { tipo: "funcao_em_datas", pessoa: "Pessoa 09", funcao: "Bateria", datas: ["2026-11-15"] },
      { tipo: "limite_participacoes", pessoa: "Pessoa 02", limitePreferido: 1, limiteMaximo: 2 },
    ],
  }) },
  { nome: "ministros-definidos", criar: () => criarCenario({
    pessoas: populacao(),
    ministros: [{ pessoa: "Pessoa 01", data: "2026-11-08" }, { pessoa: "Pessoa 14", data: null }],
  }) },
  { nome: "escala-publicada-e-rascunho-existentes", criar: () => criarCenario({
    pessoas: populacao(),
    datasDoPedido: ["2026-11-15", "2026-11-22"],
    escalasExistentes: [
      { data: "2026-11-08", situacao: "publicada", vagas: [{ funcao: "Teclado", rotulo: "Teclado", pessoa: "Pessoa 08" }] },
      { data: "2026-11-15", situacao: "rascunho", vagas: [{ funcao: "Baixo", rotulo: "Baixo", pessoa: "Pessoa 10" }] },
    ],
  }) },
  { nome: "ninguem-disponivel", criar: () => criarCenario({ pessoas: populacao().map((p) => ({ ...p, indisponivel: ["2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29"] })) }) },
  { nome: "sem-sexo-informado", criar: () => criarCenario({ pessoas: populacao().map((p) => ({ ...p, sexo: null })) }) },
];

// ===== Comparação =====

function primeiraDiferenca(a: unknown, b: unknown, caminho = "$"): string | null {
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) return `${caminho}: tipos diferentes`;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return `${caminho}: tamanhos diferentes (${a.length} × ${b.length})`;
    for (let i = 0; i < a.length; i++) {
      const d = primeiraDiferenca(a[i], b[i], `${caminho}[${i}]`);
      if (d) return d;
    }
    return null;
  }
  if (a && b && typeof a === "object") {
    const ca = Object.keys(a as object).sort();
    const cb = Object.keys(b as object).sort();
    if (ca.join("|") !== cb.join("|")) return `${caminho}: chaves diferentes (${ca.join(",")} × ${cb.join(",")})`;
    for (const k of ca) {
      const d = primeiraDiferenca((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${caminho}.${k}`);
      if (d) return d;
    }
    return null;
  }
  return a === b ? null : `${caminho}: ${JSON.stringify(a)} × ${JSON.stringify(b)}`;
}

type Amostras = Record<string, unknown>;

function lerJson<T>(arquivo: string): T {
  const caminho = join(PASTA, arquivo);
  if (!existsSync(caminho)) {
    throw new Error(`Referência ausente: ${arquivo}. Grave-a com o motor da 005 intacto: GRAVAR_REFERENCIA_005=1 npm test -- equivalencia`);
  }
  return JSON.parse(readFileSync(caminho, "utf8")) as T;
}

describe("equivalência com a 005 (regras padrão)", () => {
  it("o resultado do motor é idêntico ao da fotografia da 005 em 300 sementes e nos cenários nomeados", () => {
    const hashes: Record<string, string> = {};
    const amostras: Amostras = {};

    for (let semente = 1; semente <= SEMENTES; semente++) {
      const foto = fotografar(cenarioAleatorio(criarSorteio(semente)));
      hashes[`semente-${semente}`] = hash(canonico(foto));
      if (SEMENTES_COM_AMOSTRA.includes(semente)) amostras[`semente-${semente}`] = JSON.parse(canonico(foto));
    }
    for (const n of NOMEADOS) {
      const foto = fotografar(n.criar());
      hashes[`nomeado-${n.nome}`] = hash(canonico(foto));
      amostras[`nomeado-${n.nome}`] = JSON.parse(canonico(foto));
    }

    if (GRAVAR) {
      mkdirSync(PASTA, { recursive: true });
      writeFileSync(join(PASTA, "hashes.json"), `${JSON.stringify(hashes, null, 1)}\n`);
      writeFileSync(join(PASTA, "amostras.json"), `${JSON.stringify(amostras)}\n`);
      return;
    }

    const referencia = lerJson<Record<string, string>>("hashes.json");
    const referenciaAmostras = lerJson<Amostras>("amostras.json");
    expect(Object.keys(hashes).sort()).toEqual(Object.keys(referencia).sort());
    const divergencias: string[] = [];
    for (const chave of Object.keys(referencia)) {
      if (hashes[chave] === referencia[chave]) continue;
      const amostra = referenciaAmostras[chave];
      if (COM_MENOS_MINISTROS_QUE_DATAS.includes(chave)) {
        const antiga = amostra as { validacao: { erros: { codigo: string }[] } };
        expect(antiga.validacao.erros.map((e) => e.codigo)).toEqual(["ministros_quantidade"]);
        if (primeiraDiferenca({ ...antiga, validacao: { ...antiga.validacao, erros: [] } }, amostras[chave]) === null) continue;
      }
      const detalhe = amostra !== undefined ? ` | primeira diferença: ${primeiraDiferenca(amostra, amostras[chave])}` : "";
      divergencias.push(`${chave}${detalhe}`);
      if (divergencias.length >= 5) break;
    }
    expect(divergencias).toEqual([]);
  }, TEMPO_MAXIMO);

  it("o texto em português das regras padrão é idêntico ao da 005, menos nas duas que a 036 mudou", () => {
    const textos = Object.fromEntries(REGRAS_PADRAO_LOUVOR.map((r) => [r.codigo, descreverRegra(r)]));
    if (GRAVAR) {
      mkdirSync(PASTA, { recursive: true });
      writeFileSync(join(PASTA, "textos-regras.json"), `${JSON.stringify(textos, null, 1)}\n`);
      return;
    }
    const referencia = lerJson<Record<string, string>>("textos-regras.json");
    const mudaram = Object.keys(referencia).filter((codigo) => textos[codigo] !== referencia[codigo]);
    expect(Object.keys(textos).sort()).toEqual(Object.keys(referencia).sort());
    expect(mudaram).toEqual(["elegibilidade", "composicao_vocal"]);
  });
});
