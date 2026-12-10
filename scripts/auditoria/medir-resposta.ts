// Mede a RESPOSTA VISUAL ao toque (funcionalidade 023, RF-031 e RF-032): do toque num item de navegação até (a) o PRIMEIRO SINAL
// visível de que o app respondeu e (b) o conteúdo real da tela de destino. A diferença entre os dois é o "atraso de percepção"; o
// segundo é o tempo real da tela, que mostra se a espera vem do servidor ou só da falta de resposta visual.
//
//   npx tsx scripts/auditoria/medir-resposta.ts --url http://localhost:3000 --rotulo depois --saida docs/auditoria/resposta-visual-depois.json
//   npx tsx scripts/auditoria/medir-resposta.ts --url http://localhost:3001 --rotulo antes  --saida docs/auditoria/resposta-visual-antes.json
//
// Usa SÓ a conta fictícia do `seed.sql` do Supabase local (membro@teste.local) e só LÊ telas: nada é criado nem alterado. Celular
// (Pixel 7), rede de "conexão móvel comum" (latência de 150 ms, 1,6 Mbps) e CPU 4x mais lenta, como `medir-telas.ts`.
// Antes da funcionalidade não existe marca, esqueleto nem barra: o primeiro sinal é o próprio conteúdo novo (atraso = tempo da tela).
// Servidor de PRODUÇÃO (`npm run build && npm start`), nunca o de desenvolvimento.
import { chromium, devices } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { mediana } from "./lib/estatistica";

const SENHA_DO_SEED = "Senha1234"; // senha das contas de teste do seed local (a mesma de tests/e2e/ajuda/email.ts)
const DESTINOS = [
  { nome: "Estudos", caminho: "/estudos" },
  { nome: "Informativos", caminho: "/informativos" },
  { nome: "Ministérios", caminho: "/meus-ministerios" },
  { nome: "Escalas", caminho: "/minhas-escalas" },
] as const;

function arg(nome: string, padrao: string): string {
  const i = process.argv.indexOf(`--${nome}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : padrao;
}

type Medida = { tela: string; primeiroSinalMs: number | null; conteudoMs: number };

async function medir(url: string, repeticoes: number): Promise<Medida[]> {
  const email = process.env.AUDITORIA_EMAIL ?? "membro@teste.local";
  const senha = process.env.AUDITORIA_SENHA ?? SENHA_DO_SEED;
  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ ...devices["Pixel 7"], baseURL: url });
  // O `tsx` injeta `__name(...)` nas funções enviadas ao navegador; sem este atalho elas falham com "__name is not defined".
  await contexto.addInitScript("window.__name = (f) => f;");
  const pagina = await contexto.newPage();
  await pagina.goto("/entrar");
  await pagina.getByLabel("Email").fill(email);
  await pagina.getByLabel("Senha").fill(senha);
  await pagina.getByRole("button", { name: "Entrar" }).click();
  await pagina.waitForURL((u) => !u.pathname.startsWith("/entrar"));

  const cdp = await contexto.newCDPSession(pagina);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  const medidas: Medida[] = [];
  for (const destino of DESTINOS) {
    for (let i = 0; i < repeticoes; i++) {
      await pagina.goto("/inicio");
      await pagina.waitForLoadState("networkidle");
      // Observadores NA página: tempo (relativo ao clique) do primeiro sinal e do conteúdo do destino.
      await pagina.evaluate((caminho) => {
        const w = window as unknown as { __t0: number; __sinal: number | null; __conteudo: number | null };
        w.__t0 = 0;
        w.__sinal = null;
        w.__conteudo = null;
        document.addEventListener("click", () => (w.__t0 = performance.now()), { capture: true, once: true });
        const sinal = () => {
          if (w.__sinal === null && w.__t0 && (document.querySelector("[data-carregando]") || document.querySelector('[data-testid="esqueleto"]'))) w.__sinal = performance.now() - w.__t0;
        };
        const ciclo = () => {
          sinal();
          if (w.__conteudo === null && w.__t0 && location.pathname === caminho && document.querySelector("main h1") && !document.querySelector('[data-testid="esqueleto"]')) {
            w.__conteudo = performance.now() - w.__t0;
            if (w.__sinal === null) w.__sinal = w.__conteudo; // sem marca nem esqueleto (antes da 023): o primeiro sinal é a própria tela
          }
          if (w.__conteudo === null) requestAnimationFrame(ciclo);
        };
        requestAnimationFrame(ciclo);
      }, destino.caminho);
      await pagina.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: destino.nome }).click();
      await pagina.waitForFunction(() => (window as unknown as { __conteudo: number | null }).__conteudo !== null, undefined, { timeout: 30_000 });
      const r = await pagina.evaluate(() => ({ sinal: (window as unknown as { __sinal: number | null }).__sinal, conteudo: (window as unknown as { __conteudo: number }).__conteudo }));
      medidas.push({ tela: destino.nome, primeiroSinalMs: r.sinal, conteudoMs: r.conteudo });
    }
  }
  await navegador.close();
  return medidas;
}

async function principal() {
  const url = arg("url", "http://localhost:3000");
  const rotulo = arg("rotulo", "depois");
  const repeticoes = Number(arg("repeticoes", "5"));
  const saida = arg("saida", "");
  const medidas = await medir(url, repeticoes);
  const resumo = DESTINOS.map((d) => {
    const dela = medidas.filter((m) => m.tela === d.nome);
    return {
      tela: d.nome,
      primeiroSinalMs: Math.round(mediana(dela.map((m) => m.primeiroSinalMs ?? m.conteudoMs))),
      conteudoMs: Math.round(mediana(dela.map((m) => m.conteudoMs))),
    };
  });
  console.log(`\nResposta visual (${rotulo}, mediana de ${repeticoes} toques por tela, celular com rede e CPU limitadas)`);
  console.log("Tela".padEnd(14) + "Primeiro sinal".padEnd(18) + "Conteúdo");
  for (const r of resumo) console.log(r.tela.padEnd(14) + `${r.primeiroSinalMs} ms`.padEnd(18) + `${r.conteudoMs} ms`);
  if (saida) {
    mkdirSync(path.dirname(saida), { recursive: true });
    writeFileSync(saida, JSON.stringify({ rotulo, url, repeticoes, perfil: "Pixel 7, latência 150 ms, 1,6 Mbps, CPU 4x", resumo, medidas }, null, 2) + "\n");
    console.log(`\nGravado em ${saida}`);
  }
}

principal().catch((e) => {
  console.error(e);
  process.exit(1);
});
