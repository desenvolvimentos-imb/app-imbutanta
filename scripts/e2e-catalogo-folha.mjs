import { spawnSync } from "node:child_process";

for (const estado of ["publicado", "vazio"]) {
  console.log(`Build de produção para o teste da folha com catálogo ${estado}`);
  const env = { ...process.env, E2E_DEV: "", FOLHA_CATALOGO_E2E: estado };
  for (const [comando, ...args] of [
    ["npm", "run", "build"],
    ["npx", "playwright", "test", "tests/e2e/folha-culto-ordem.spec.ts", "--grep", "@catalogo-folha"],
  ]) {
    const resultado = spawnSync(comando, args, { env, stdio: "inherit" });
    if (resultado.status !== 0) process.exit(resultado.status ?? 1);
  }
}
