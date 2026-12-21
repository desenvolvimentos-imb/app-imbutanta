// Roda os testes e2e na máquina de quem desenvolve, do jeito rápido: contra o BUILD DE PRODUÇÃO (como a CI),
// e só nas áreas que a mudança toca (mesma decisão da CI, `scripts/ci/decidir-escopo.mjs`).
//   npm run test:e2e                 # áreas tocadas desde a `develop` (inclui o que ainda não foi commitado)
//   npm run test:e2e -- --base HEAD~3
//   npm run test:e2e -- --completa   # a suíte inteira, mas em modo produção
//   npm run test:e2e -- --sem-build  # reaproveita o build anterior (só se o código não mudou)
//   npm run test:e2e -- --listar     # só mostra o que rodaria
//   npm run test:e2e -- --reset-banco # `supabase db reset` antes (APAGA o banco local; os testes mudam dados do seed)
// É o `npm run test:e2e` (o padrão). Contra o servidor de desenvolvimento (`npm run test:e2e:dev`) cada tela compila na
// 1ª visita e estoura o tempo dos testes (1,9 h e dezenas de falhas falsas contra ~12 min em produção).
import { execFileSync, spawnSync } from "node:child_process";
import { lerMapa, listarE2e, RAIZ } from "./ci/lib/arquivos.mjs";
import { decidirEscopo } from "./ci/lib/escopo.mjs";

const args = process.argv.slice(2);
const opcao = (nome) => {
  const i = args.indexOf(`--${nome}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const tem = (nome) => args.includes(`--${nome}`);
const git = (...a) => execFileSync("git", a, { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

function arquivosAlterados() {
  const base = opcao("base") ?? "origin/develop";
  const ancora = git("merge-base", base, "HEAD").trim();
  const caminhos = new Set();
  // contra a âncora (e não `âncora...HEAD`) para incluir o que está no disco e ainda não foi commitado
  for (const linha of git("diff", "--name-status", "--find-renames", ancora).split("\n").filter(Boolean)) {
    for (const c of linha.split("\t").slice(1)) caminhos.add(c);
  }
  for (const c of git("ls-files", "--others", "--exclude-standard").split("\n").filter(Boolean)) caminhos.add(c);
  return [...caminhos];
}

let decisao;
try {
  decisao = decidirEscopo({
    evento: "pull_request",
    destino: "develop",
    mapa: lerMapa(),
    todosE2e: listarE2e(),
    arquivos: tem("completa") ? [] : arquivosAlterados(),
    forcarCompleta: tem("completa"),
  });
} catch (erro) {
  console.error(`Não foi possível decidir o escopo (${erro.message}); rodando a suíte completa.`);
  decisao = decidirEscopo({ evento: "push", destino: "local", mapa: lerMapa(), todosE2e: listarE2e() });
}

console.log(`Escopo: ${decisao.completa ? "suíte completa" : "parcial"} — ${decisao.motivo}`);
console.log(`${decisao.e2e.length} arquivo(s) e2e${decisao.areas.length ? `, áreas: ${decisao.areas.join(", ")}` : ""}`);
if (tem("listar")) {
  console.log(decisao.e2e.join("\n"));
  process.exit(0);
}

const executar = (comando, argumentos, env = {}) =>
  spawnSync(comando, argumentos, { cwd: RAIZ, stdio: "inherit", env: { ...process.env, ...env } }).status ?? 1;

// Nunca por padrão: o banco local pode ter dados reais de teste manual. A CI sempre parte de um banco novo.
if (tem("reset-banco")) {
  const status = executar("npx", ["supabase", "db", "reset"]);
  if (status !== 0) process.exit(status);
}

if (!tem("sem-build")) {
  const status = executar("npm", ["run", "build"]);
  if (status !== 0) process.exit(status);
}
// `playwright.config.ts` já sobe `npm run start` (build de produção) por padrão.
const statusE2e = executar("npx", ["playwright", "test", ...decisao.e2e], { E2E_DEV: "" });
const statusCatalogo = decisao.e2e.includes("tests/e2e/folha-culto-ordem.spec.ts")
  ? executar("node", ["scripts/e2e-catalogo-folha.mjs"])
  : 0;
process.exit(statusE2e || statusCatalogo);
