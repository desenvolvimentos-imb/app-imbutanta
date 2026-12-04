// Tabelas COMPACTAS do relatório, geradas do arquivo de medições (feature 009; contrato do relatório, regra:
// "números do relatório vêm do JSON, nunca de digitação"). Cada tabela junta várias medições do mesmo tema em
// uma linha. Para a lista completa, uma medição por linha, use `comparar.ts --tabela`.
//
//   npx tsx scripts/auditoria/tabelas-do-relatorio.ts <medicoes.json> [telas|online|fria|banco|codigo|contexto|ci|todas]
import { readFileSync } from "node:fs";
import { lerArquivoMedicoes, type Medicao } from "./lib/medicao";
import { TELAS } from "./lib/telas";

const arquivo = process.argv[2];
const quais = process.argv[3] ?? "todas";
if (!arquivo) {
  console.error("Uso: npx tsx scripts/auditoria/tabelas-do-relatorio.ts <medicoes.json> [telas|online|fria|banco|codigo|contexto|ci|todas]");
  process.exit(2);
}
const { perfil, medicoes } = lerArquivoMedicoes(readFileSync(arquivo, "utf8"));
const porId = new Map(medicoes.map((m) => [m.id, m]));

const n = (v: number): string => (Number.isInteger(v) ? String(v) : String(Math.round(v * 10) / 10));
/** Valor, e a faixa quando há (tempos): `508 (496–600)`. */
const valor = (m: Medicao | undefined): string => (!m ? "—" : m.exata || !m.faixa ? n(m.valor) : `${n(m.valor)} (${n(m.faixa.min)}–${n(m.faixa.max)})`);
const kb = (m: Medicao | undefined): string => (!m ? "—" : n(m.valor / 1024));
const linha = (...celulas: string[]) => `| ${celulas.join(" | ")} |`;
const tabela = (cabecalho: string[], linhas: string[][]) => [linha(...cabecalho), linha(...cabecalho.map(() => "---")), ...linhas.map((l) => linha(...l))].join("\n");

function telas(): string {
  const m = (tela: string, estado: string, metrica: string) => porId.get(`tela.${tela}.${estado}.${metrica}`);
  const linhas = TELAS.flatMap((t) =>
    (["fria", "quente"] as const).map((estado) => [
      `${t.id} (${estado})`,
      valor(m(t.id, estado, "ttfb")),
      valor(m(t.id, estado, "lcp")),
      valor(m(t.id, estado, "carga")),
      valor(m(t.id, estado, "requisicoes")),
      kb(m(t.id, estado, "bytes")),
      kb(m(t.id, estado, "bytesJs")),
      valor(m(t.id, estado, "chamadas.total")),
      valor(m(t.id, estado, "chamadas.sequenciais")),
      valor(m(t.id, estado, "chamadas.repetidas")),
    ]),
  );
  return tabela(["Tela (estado)", "TTFB ms", "LCP ms", "Carga ms", "Requisições", "KB", "JS KB", "Chamadas", "Em fila", "Repetidas"], linhas);
}

/** As duas telas sem login, lado a lado: servidor local, produção (`main`) e o ambiente online de desenvolvimento (`develop`). */
function online(): string {
  const origens: [string, string][] = [["local", "tela"], ["produção (main)", "producao.tela"], ["desenvolvimento online (develop)", "preview.tela"]];
  const linhas: string[][] = [];
  for (const tela of ["entrada", "publica"]) {
    for (const estado of ["fria", "quente"]) {
      for (const [nome, prefixo] of origens) {
        const m = (metrica: string) => porId.get(`${prefixo}.${tela}.${estado}.${metrica}`);
        if (!m("ttfb")) continue;
        linhas.push([`${tela} (${estado})`, nome, String(m("ttfb")!.repeticoes), valor(m("ttfb")), valor(m("lcp")), valor(m("carga")), valor(m("requisicoes")), kb(m("bytes"))]);
      }
    }
  }
  return tabela(["Tela (estado)", "Onde", "Visitas", "TTFB ms", "LCP ms", "Carga ms", "Requisições", "KB"], linhas);
}

/** Primeiro acesso depois de inatividade: fria × quente, e se as faixas de fato se separam (a regra do projeto para "melhorou/piorou"). */
function fria(): string {
  const origens: [string, string][] = [["local", "tela"], ["produção (main)", "producao.tela"], ["desenvolvimento online (develop)", "preview.tela"]];
  const linhas: string[][] = [];
  for (const tela of ["entrada", "publica"]) {
    for (const [nome, prefixo] of origens) {
      const id = (estado: string, metrica: string) => porId.get(`${prefixo}.${tela}.${estado}.${metrica}`);
      const f = id("fria", "lcp");
      const q = id("quente", "lcp");
      if (!f || !q || !f.faixa || !q.faixa) continue;
      const celulas = ["lcp", "carga"].flatMap((metrica) => {
        const mf = id("fria", metrica)!;
        const mq = id("quente", metrica)!;
        const delta = mf.valor - mq.valor;
        const separadas = Math.abs(delta) > mf.faixa!.max - mf.faixa!.min && Math.abs(delta) > mq.faixa!.max - mq.faixa!.min;
        return [valor(mq), valor(mf), `${delta >= 0 ? "+" : ""}${n(delta)}${separadas ? "" : " (faixas se cruzam)"}`];
      });
      linhas.push([tela, nome, `${q.repeticoes} / ${f.repeticoes}`, ...celulas]);
    }
  }
  return tabela(["Tela", "Onde", "Visitas (quente / fria)", "LCP quente", "LCP fria", "Diferença", "Carga quente", "Carga fria", "Diferença"], linhas);
}

function banco(): string {
  const consultas = [...new Set(medicoes.filter((x) => x.id.startsWith("banco.") && x.id.endsWith(".tempo")).map((x) => x.id.slice(0, -".tempo".length)))];
  const linhas = consultas.map((base) => [
    base.replace("banco.", ""),
    valor(porId.get(`${base}.tempo`)),
    valor(porId.get(`${base}.linhasLidas`)),
    valor(porId.get(`${base}.chamadasDeFuncao`)),
    valor(porId.get(`${base}.varreduras`)),
  ]);
  const resumo = ["banco.varreduras.tabelas", "banco.politicas.funcaoPorLinha", "banco.chavesSemIndice"].map((id) => [id, valor(porId.get(id)), porId.get(id)?.unidade ?? ""]);
  return [tabela(["Tela/consulta", "Tempo ms", "Linhas lidas", "Chamadas de função", "Varreduras"], linhas), "", tabela(["Medição", "Valor", "Unidade"], resumo)].join("\n");
}

function codigo(): string {
  const areas = [...new Set(medicoes.filter((x) => /^codigo\.[^.]+\.linhas$/.test(x.id)).map((x) => x.id.split(".")[1]))].filter((a) => a !== "maiorArquivo");
  const linhas = areas.map((a) => [a, valor(porId.get(`codigo.${a}.arquivos`)), valor(porId.get(`codigo.${a}.linhas`)), kb(porId.get(`codigo.${a}.bytes`))]);
  const extra = [
    ["dependências de produção", valor(porId.get("codigo.dependencias.producao"))],
    ["dependências de desenvolvimento", valor(porId.get("codigo.dependencias.desenvolvimento"))],
    ["maior arquivo (linhas)", valor(porId.get("codigo.maiorArquivo.linhas"))],
    ["pacote compartilhado do navegador (bytes comprimidos, estimado)", valor(porId.get("codigo.pacotes.compartilhado"))],
  ];
  return [tabela(["Área", "Arquivos", "Linhas", "KB"], linhas), "", tabela(["Medição", "Valor"], extra)].join("\n");
}

function contexto(): string {
  const tarefas = [...new Set(medicoes.filter((x) => x.id.startsWith("contexto.tarefa.")).map((x) => x.id.split(".")[2]))];
  const lado = (t: string, l: string) => porId.get(`contexto.tarefa.${t}.${l}.tokensEstimados`);
  const linhas = tarefas.map((t) => [
    t,
    valor(porId.get(`contexto.tarefa.${t}.antes.arquivos`)),
    valor(porId.get(`contexto.tarefa.${t}.antes.linhas`)),
    valor(lado(t, "antes")),
    valor(porId.get(`contexto.tarefa.${t}.depois.linhas`)),
    valor(lado(t, "depois")),
  ]);
  return tabela(["Tarefa típica", "Arquivos (antes)", "Linhas (antes)", "Tokens~ (antes)", "Linhas (depois)", "Tokens~ (depois)"], linhas);
}

function ci(): string {
  const etapas = ["npm-ci", "lint", "tipos", "unitarios", "supabase-start", "pgtap", "integracao", "navegador", "e2e", "outras"];
  const linhas = etapas.map((e) => [
    e,
    valor(porId.get(`ci.recente.etapa.${e}`)),
    valor(porId.get(`ci.etapa.${e}`)),
  ]);
  const resumo = [
    ["ci.recente.total (últimas 5 verdes)", valor(porId.get("ci.recente.total")), "s"],
    ["ci.total (últimas 20 verdes)", valor(porId.get("ci.total")), "s"],
    ["ci.recente.espera", valor(porId.get("ci.recente.espera")), "s"],
    ["ci.grupo.e2e.participacao (últimas 20)", valor(porId.get("ci.grupo.e2e.participacao")), "%"],
    ["ci.intermitencia.taxa", valor(porId.get("ci.intermitencia.taxa")), "%"],
    ["ci.intermitencia.doAmbiente", valor(porId.get("ci.intermitencia.doAmbiente")), "conteúdos"],
    ["ci.intermitencia.doTeste", valor(porId.get("ci.intermitencia.doTeste")), "conteúdos"],
    ["ci.falhasReais", valor(porId.get("ci.falhasReais")), "conteúdos"],
    ["ci.repetidas", valor(porId.get("ci.repetidas")), "execuções"],
    ["ci.execucoes.janela", valor(porId.get("ci.execucoes.janela")), "execuções"],
    ["migracoes.aplicar.total", valor(porId.get("migracoes.aplicar.total")), "s"],
    ["ci.minutos.2026-11", valor(porId.get("ci.minutos.2026-11")), "min"],
    ["ci.minutos.2026-12", valor(porId.get("ci.minutos.2026-12")), "min"],
  ];
  return [tabela(["Etapa", "Últimas 5 verdes (s)", "Últimas 20 verdes (s)"], linhas), "", tabela(["Medição", "Valor", "Unidade"], resumo)].join("\n");
}

const secoes: Record<string, () => string> = { telas, online, fria, banco, codigo, contexto, ci };
const escolhidas = quais === "todas" ? Object.keys(secoes) : [quais];
for (const nome of escolhidas) {
  if (!secoes[nome]) {
    console.error(`Tabela desconhecida: ${nome}`);
    process.exit(2);
  }
  console.log(`<!-- ${nome}: gerado de ${arquivo} (perfil: ${perfil.dispositivo}, ${perfil.rede.descidaKbps}/${perfil.rede.subidaKbps} kbps, ${perfil.rede.latenciaMs} ms, CPU ${perfil.cpu}×, ${perfil.repeticoes} repetições) -->`);
  console.log(secoes[nome]());
  console.log();
}
