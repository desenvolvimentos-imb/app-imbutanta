// CLI: importa UMA versão de um arquivo local para o Supabase LOCAL (feature 030, ADR 0043). Não baixa nada (o download é `baixar-blivre.ts`). Uso:
//   npx tsx scripts/biblia/importar-supabase.ts --versao blivre-2018-tr [--seco]            (BLIVRE TR, CC BY 3.0 BR; revisão fixa 2018.2.0-tr)
//   npx tsx scripts/biblia/importar-supabase.ts --versao blivre-2018-tr --exportar-sql   (só gera o .sql local para um operador aplicar em outro ambiente; T074)
//   npx tsx scripts/biblia/importar-supabase.ts --versao nvi|ntlh --revisao <rótulo> [--seco] (extensões futuras: só com autorização escrita do titular)
// Arquivos (todos em `dados-locais/biblia/`, ignorado pelo Git; este script recusa qualquer outro lugar):
//   blivre-2018.2.0-tr/bliv-tr_vpl.txt   o VPL extraído e conferido por `baixar-blivre.ts` (SHA-256 fixado)
//   <ARQUIVO>.json + autorizacao-<versao>.json   NVI/NTLH (formato `Autorizacao` em importar-corpus.ts), nunca versionados
// Saída: contagem de versículos e `<versao>.estrutura.json` (só números, sem texto) para a migração que publica o catálogo.
// Banco: só o Supabase LOCAL (127.0.0.1/localhost). Nunca aponta para produção.
import { createClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { BLIVRE, gerarSqlDeImportacao, importarBlivreVpl, importarCorpus, VERSOES_SOB_PERMISSAO, type Gravador, type ResultadoDaImportacao, type VersaoSobPermissao } from "./importar-corpus";

const RAIZ = resolve(__dirname, "../..");
const PASTA = resolve(RAIZ, "dados-locais/biblia");
const LOTE = 1000;

const arg = (nome: string) => {
  const i = process.argv.indexOf(`--${nome}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

function dentroDaPasta(caminho: string): boolean {
  const r = relative(PASTA, resolve(caminho));
  return !r.startsWith("..") && !r.startsWith("/");
}

function gravadorLocal(): Gravador {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (n: string) => saida.match(new RegExp(`^${n}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  const url = pega("API_URL");
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(url)) throw new Error("recusado: o destino não é o Supabase local");
  const cliente = createClient(url, pega("SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
  return {
    async substituir(versao, revisao, linhas) {
      const del = await cliente.from("biblia_versiculos").delete().eq("versao", versao).eq("revisao", revisao);
      if (del.error) throw new Error(`falha ao limpar versão anterior: ${del.error.code}`);
      for (let i = 0; i < linhas.length; i += LOTE) {
        const r = await cliente.from("biblia_versiculos").insert(linhas.slice(i, i + LOTE));
        if (r.error) throw new Error(`falha ao gravar lote ${i / LOTE + 1}: ${r.error.code}`); // sem eco do conteúdo
      }
    },
  };
}

async function principal() {
  const versao = arg("versao");
  const seco = process.argv.includes("--seco");
  const gravador = (): Gravador => (seco ? { substituir: async () => undefined } : gravadorLocal());
  let revisao: string;
  let r: ResultadoDaImportacao;

  if (versao === BLIVRE.versao) {
    revisao = BLIVRE.revisao;
    const arquivo = resolve(PASTA, "blivre-2018.2.0-tr", BLIVRE.arquivoTexto);
    if (!dentroDaPasta(arquivo)) throw new Error("caminho fora de dados-locais/biblia");
    if (!existsSync(arquivo)) {
      console.error(`falta ${relative(RAIZ, arquivo)}: rode antes \`npx tsx scripts/biblia/baixar-blivre.ts\``);
      process.exit(3);
    }
    const exportar = process.argv.includes("--exportar-sql");
    // Com --exportar-sql nada é gravado em banco algum: o gravador só escreve o arquivo SQL em dados-locais/biblia (ignorado pelo Git).
    const paraArquivo: Gravador = {
      substituir: async (v, rv, linhas) => {
        const saida = resolve(PASTA, `${v}.importacao.sql`);
        if (!dentroDaPasta(saida)) throw new Error("caminho fora de dados-locais/biblia");
        writeFileSync(saida, gerarSqlDeImportacao(v, rv, linhas));
        console.log(`SQL gerado: ${relative(RAIZ, saida)} (aplicar com psql, credencial do operador; nada foi enviado)`);
      },
    };
    r = await importarBlivreVpl({ conteudo: readFileSync(arquivo, "utf8"), gravador: exportar ? paraArquivo : gravador(), seco });
  } else {
    const alvo = versao as VersaoSobPermissao | undefined;
    revisao = arg("revisao") ?? "";
    if (!alvo || !(alvo in VERSOES_SOB_PERMISSAO) || !/^[A-Za-z0-9._-]{1,40}$/.test(revisao)) {
      console.error("uso: --versao blivre-2018-tr | --versao nvi|ntlh --revisao <rótulo> [--seco]");
      process.exit(2);
    }
    const arquivo = resolve(PASTA, VERSOES_SOB_PERMISSAO[alvo].arquivo);
    const autorizacaoCaminho = resolve(PASTA, `autorizacao-${alvo}.json`);
    if (!dentroDaPasta(arquivo) || !dentroDaPasta(autorizacaoCaminho)) throw new Error("caminho fora de dados-locais/biblia");
    // Autorização primeiro: sem ela o arquivo de texto nem é aberto.
    if (!existsSync(autorizacaoCaminho)) {
      console.error(`BLOQUEADO: falta ${relative(RAIZ, autorizacaoCaminho)} (licença escrita do titular). Nada foi lido nem gravado.`);
      process.exit(3);
    }
    if (!existsSync(arquivo)) {
      console.error(`falta o arquivo local ${relative(RAIZ, arquivo)}`);
      process.exit(3);
    }
    r = await importarCorpus({
      versao: alvo,
      revisao,
      conteudo: readFileSync(arquivo, "utf8"),
      autorizacao: JSON.parse(readFileSync(autorizacaoCaminho, "utf8")),
      gravador: gravador(),
      seco,
    });
  }
  if (!r.ok) {
    console.error(`BLOQUEADO (${r.etapa}):\n- ${r.problemas.join("\n- ")}`);
    process.exit(4);
  }
  writeFileSync(resolve(PASTA, `${versao}.estrutura.json`), JSON.stringify(r.estrutura));
  console.log(`${seco ? "validado (seco)" : process.argv.includes("--exportar-sql") ? "preparado (nada gravado em banco)" : "importado"}: ${versao}/${revisao}, ${r.versiculos} versículos`);
}

principal().catch((e: Error) => {
  console.error(e.message);
  process.exit(1);
});
