// Capturas pontuais (fora da CI) para a comparação do RF-029 / SC-012 da funcionalidade 028: o celular (390 px) e a impressão
// dos relatórios e do Resultado do mês NÃO podem mudar. Tira as mesmas capturas de um app em execução e grava PNG em uma pasta.
// Rode uma vez contra a base (antes) e outra contra a versão nova (depois) e compare as pastas com `--comparar`.
//
// Uso: npx tsx scripts/auditoria/capturar-relatorios.ts <urlDoApp> <pastaDeSaida>
//      npx tsx scripts/auditoria/capturar-relatorios.ts --comparar <pastaAntes> <pastaDepois>
// Exige o Supabase local no ar e o seed (conta fictícia de administrador). Não grava nada no banco.
import { createServerClient } from "@supabase/ssr";
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { configLocal } from "../../tests/e2e/ajuda/admin";
import { SENHA } from "../../tests/e2e/ajuda/email";

const LOUVOR = "22222222-2222-2222-2222-222222222201";
const TELAS: Array<{ nome: string; rota: string }> = [
  { nome: "relatorios", rota: "/relatorios" },
  { nome: "resultado-conferencia", rota: `/ministerios/${LOUVOR}/resultado?visao=conferencia&mes=2026-11` },
  { nome: "resultado-relatorio", rota: `/ministerios/${LOUVOR}/resultado?visao=relatorio&mes=2026-11` },
  { nome: "resultado-limitacoes", rota: `/ministerios/${LOUVOR}/resultado?visao=limitacoes&mes=2026-11` },
  { nome: "imprimir-relatorio", rota: "/relatorios/imprimir?escopo=todos&periodo=este-mes" },
];

async function cookies(url: string) {
  const { url: api, anon } = configLocal();
  const guardados = new Map<string, string>();
  const cliente = createServerClient(api, anon, {
    cookies: { getAll: () => [], setAll: (l) => l.forEach(({ name, value }) => guardados.set(name, value)) },
  });
  const { error } = await cliente.auth.signInWithPassword({ email: "admin@teste.local", password: SENHA });
  if (error) throw new Error(`Login do administrador de teste falhou: ${error.message}`);
  return [...guardados].map(([name, value]) => ({ name, value, url }));
}

async function capturar(url: string, saida: string) {
  mkdirSync(saida, { recursive: true });
  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await contexto.addCookies(await cookies(url));
  const page = await contexto.newPage();
  for (const t of TELAS) {
    await page.goto(url + t.rota, { waitUntil: "networkidle" });
    // Celular em tela, página inteira.
    await page.emulateMedia({ media: "screen" });
    await page.screenshot({ path: path.join(saida, `${t.nome}.celular.png`), fullPage: true });
    // Impressão: mesma página em mídia `print`, na largura de uma folha A4 (794 px a 96 dpi), que é onde o navegador a monta de verdade
    // (nessa largura as classes `md:` valem, e só as `print:` devolvem o visual de impressão).
    await page.setViewportSize({ width: 794, height: 1123 });
    await page.emulateMedia({ media: "print" });
    await page.screenshot({ path: path.join(saida, `${t.nome}.impressao.png`), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
  }
  await navegador.close();
  console.log(`Capturas gravadas em ${saida}`);
}

function comparar(antes: string, depois: string) {
  let iguais = 0;
  const diferentes: string[] = [];
  for (const nome of readdirSync(antes).filter((n) => n.endsWith(".png"))) {
    const b = path.join(depois, nome);
    if (!existsSync(b)) {
      diferentes.push(`${nome} (falta no depois)`);
      continue;
    }
    if (readFileSync(path.join(antes, nome)).equals(readFileSync(b))) iguais++;
    else diferentes.push(nome);
  }
  console.log(`${iguais} captura(s) idêntica(s); ${diferentes.length} diferente(s)${diferentes.length ? ":\n- " + diferentes.join("\n- ") : "."}`);
  return diferentes.length === 0 ? 0 : 1;
}

const [a, b, c] = process.argv.slice(2);
if (a === "--comparar" && b && c) process.exit(comparar(b, c));
else if (a && b) void capturar(a.replace(/\/$/, ""), b);
else {
  console.error("Uso: npx tsx scripts/auditoria/capturar-relatorios.ts <urlDoApp> <pasta>  |  --comparar <antes> <depois>");
  process.exit(2);
}
