// CLI: baixa SÓ o asset oficial da BLIVRE TR (feature 030, ADR 0043) para `dados-locais/biblia/` (ignorado pelo Git), confere o SHA-256 do zip e do `.txt`
// extraído e recusa qualquer divergência. Reprodutível: URL e digests ficam fixados em `importar-corpus.ts` (`BLIVRE`). Não grava no banco.
//   npx tsx scripts/biblia/baixar-blivre.ts
// Licença do texto: CC BY 3.0 BR — o crédito é obrigatório na tela (ver `src/lib/biblia/publicado.ts`).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { BLIVRE, sha256De } from "./importar-corpus";

const RAIZ = resolve(__dirname, "../..");
const PASTA = resolve(RAIZ, "dados-locais/biblia");
const DESTINO = resolve(PASTA, "blivre-2018.2.0-tr");

async function principal() {
  mkdirSync(DESTINO, { recursive: true });
  const zip = resolve(PASTA, BLIVRE.arquivoZip);
  if (!existsSync(zip)) {
    const resposta = await fetch(BLIVRE.urlZip);
    if (!resposta.ok) throw new Error(`download falhou: ${resposta.status}`);
    writeFileSync(zip, new Uint8Array(await resposta.arrayBuffer()));
  }
  if (sha256De(readFileSync(zip)) !== BLIVRE.sha256Zip) throw new Error("SHA-256 do zip diferente do registrado: nada foi extraído");
  // Extração em pasta própria, sem executar nada do conteúdo.
  execFileSync("unzip", ["-oq", zip, BLIVRE.arquivoTexto, "-d", DESTINO]);
  const texto = resolve(DESTINO, BLIVRE.arquivoTexto);
  if (sha256De(readFileSync(texto)) !== BLIVRE.sha256Texto) throw new Error("SHA-256 do .txt diferente do registrado");
  console.log(`ok: ${BLIVRE.arquivoZip} e ${BLIVRE.arquivoTexto} conferidos (SHA-256 fixado)`);
}

principal().catch((e: Error) => {
  console.error(e.message);
  process.exit(1);
});
