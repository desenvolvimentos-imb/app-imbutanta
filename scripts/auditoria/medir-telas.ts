// Mede o carregamento das telas principais em "conexão móvel comum" (feature 009; contrato de medições,
// itens 1, 2 e 4) e grava o texto das telas para provar, depois de cada correção, que nada mudou.
//
// Local (servidor de PRODUÇÃO, não o de desenvolvimento; é preciso `npm run build` antes e a porta livre):
//   npx tsx scripts/auditoria/medir-telas.ts                         # mede e mostra um resumo (nada é gravado)
//   npx tsx scripts/auditoria/medir-telas.ts --saida <medicoes.json> # grava as medições (cria o arquivo com o perfil)
//   npx tsx scripts/auditoria/medir-telas.ts --texto                 # grava o texto das telas em .auditoria-local/
//   npx tsx scripts/auditoria/medir-telas.ts --texto --comparar      # compara com o gravado: "igual" ou o que mudou
//   npx tsx scripts/auditoria/medir-telas.ts --chamadas              # lista, por tela, as chamadas ao Supabase na ordem (para entender)
// Produção (sem login, só `entrada` e `publica`; no máximo ~7 acessos por tela):
//   npx tsx scripts/auditoria/medir-telas.ts --producao <url> --estado fria|quente --visitas 4 --saida <medicoes.json>
//     --rotulo producao|preview   quem é a URL (padrão producao): vira o prefixo dos ids (`producao.tela.*`), para não
//                                 substituir as medições locais; `preview` é o ambiente online de desenvolvimento
//     --telas entrada,publica     o que medir (a produção pode ainda não ter a tela pública)
//     --espera 16                 minutos de espera ANTES de cada rodada (estado fria: ≥ 15 min sem acesso)
//     --logado                    inclui as telas que exigem login, com CONTAS DE TESTE do ambiente medido (nunca contas
//                                 reais). As credenciais vêm só de variáveis de ambiente do terminal, nunca de argumento:
//                                   AUDITORIA_MEMBRO_EMAIL / _SENHA, AUDITORIA_LIDER_EMAIL / _SENHA, AUDITORIA_ADMIN_EMAIL / _SENHA
//                                   AUDITORIA_MINISTERIO   UUID do ministério que a conta de líder lidera (rotas do Louvor)
//                                 (só as contas das telas escolhidas em --telas são exigidas). O login é feito uma vez por
//                                 conta, fora da medição; a sessão fica numa pasta temporária apagada ao terminar. Só leitura
//                                 de telas: nada é criado nem alterado no ambiente.
//
// Como "fria" e "quente" são medidas: o servidor local é INICIADO de novo a cada partida (--repeticoes
// partidas). Em cada partida, a primeira visita a uma tela é a fria e as seguintes são quentes. A ordem das
// telas gira a cada partida para a primeira não pagar sozinha o custo do servidor recém-iniciado. O navegador
// começa SEMPRE sem cache (contexto novo a cada visita), então mede-se o primeiro acesso de quem chega; uma
// pessoa que volta, com os arquivos já no navegador, baixaria menos. Link do Next (`_rsc`) é bloqueado para
// as pré-buscas não contarem como trabalho da página, e a barra de comentários que a Vercel põe só nas páginas de
// preview (`vercel.live`) também, para o ambiente online de desenvolvimento medir só o app.
//
// Logo após subir o servidor, uma requisição de AQUECIMENTO a uma rota que não é medida (`/termos`) paga o
// custo do processo recém-iniciado (primeira requisição do Node, JIT). Sem ela, esse custo cairia na primeira
// tela de cada partida e sujaria a faixa de quem calhasse de ser a primeira. Assim, "fria" é só o custo da
// PRIMEIRA visita àquela tela (carregar os módulos da rota); o custo de processo frio em produção (Vercel
// após inatividade) é medido à parte, em produção, e é característica do plano gratuito.
import { chromium, devices, type Browser, type BrowserContext } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createConnection } from "node:net";
import os from "node:os";
import path from "node:path";
import { naJanela, lerRegistro, resumirChamadas, type Chamada } from "./lib/chamadas";
import { compararTexto, limparTexto } from "./lib/caracterizacao";
import { contasDoAmbiente, rotaNoAmbiente, type Conta, type ContasDoAmbiente } from "./lib/contas-ambiente";
import { lerMassa, RAIZ, urlDoSupabaseLocal } from "./lib/banco-local";
import { gravarMedicoes } from "./lib/gravar";
import { mediana } from "./lib/estatistica";
import { criarPerfil, PERFIL_PADRAO } from "./lib/perfil";
import { CONTAS, TELAS, medicoesDeTela, ordemDaPartida, type Ator, type DefinicaoDeTela, type Estado, type Visita } from "./lib/telas";

const LOCAL = path.join(RAIZ, ".auditoria-local");
const SESSOES = path.join(LOCAL, "sessoes");
const CARACTERIZACAO = path.join(LOCAL, "caracterizacao");
const CHAMADAS = path.join(os.tmpdir(), "imbutanta-chamadas.jsonl");
const PRELOAD = "./scripts/auditoria/contar-chamadas.cjs";
const NEXT = path.join(RAIZ, "node_modules", "next", "dist", "bin", "next");
const LOUVOR = "22222222-2222-2222-2222-222222222201";
const INFORMATIVO_PUBLICO = "88888888-8888-8888-8888-888888888811";

// --- Argumentos -------------------------------------------------------------------------------------

type Opcoes = {
  saida?: string;
  partidas: number;
  quentes: number;
  telas?: string[];
  porta: number;
  producao?: string;
  estado?: Estado;
  visitas: number;
  rotulo: string;
  esperaMin: number;
  logado: boolean;
  texto: boolean;
  comparar: boolean;
  chamadas: boolean;
};

function lerOpcoes(argv: string[]): Opcoes {
  const valor = (nome: string) => (argv.includes(nome) ? argv[argv.indexOf(nome) + 1] : undefined);
  return {
    saida: valor("--saida"),
    partidas: Number(valor("--repeticoes") ?? 5),
    quentes: Number(valor("--quentes") ?? 2),
    telas: valor("--telas")?.split(","),
    porta: Number(valor("--porta") ?? 3000),
    producao: valor("--producao"),
    estado: valor("--estado") as Estado | undefined,
    visitas: Number(valor("--visitas") ?? 5),
    rotulo: valor("--rotulo") ?? "producao",
    esperaMin: Number(valor("--espera") ?? 0),
    logado: argv.includes("--logado"),
    texto: argv.includes("--texto"),
    comparar: argv.includes("--comparar"),
    chamadas: argv.includes("--chamadas"),
  };
}

// --- Servidor local ---------------------------------------------------------------------------------

function portaOcupada(porta: number): Promise<boolean> {
  return new Promise((resolver) => {
    const conexao = createConnection({ port: porta, host: "127.0.0.1" });
    conexao.once("connect", () => (conexao.destroy(), resolver(true)));
    conexao.once("error", () => resolver(false));
  });
}

async function subirServidor(porta: number, comRegistrador: boolean): Promise<ChildProcess> {
  const ambiente: NodeJS.ProcessEnv = { ...process.env, PORT: String(porta), AUDITORIA_CHAMADAS: CHAMADAS };
  // Caminho relativo à pasta do projeto (onde o servidor roda): o `NODE_OPTIONS` não aceita espaço sem aspas, e a
  // pasta do projeto pode ter espaço no nome. É o mesmo comando que o contrato descreve.
  if (comRegistrador) ambiente.NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ""} --require ${PRELOAD}`.trim();
  const servidor = spawn(process.execPath, [NEXT, "start", "-p", String(porta)], { cwd: RAIZ, env: ambiente, stdio: ["ignore", "pipe", "pipe"] });
  let saida = "";
  await new Promise<void>((pronto, falha) => {
    const limite = setTimeout(() => falha(new Error(`O servidor não ficou pronto em 60 s:\n${saida}`)), 60_000);
    const ouvir = (dados: Buffer) => {
      saida += dados.toString();
      if (/Ready in|ready started server|Local:/.test(saida)) {
        clearTimeout(limite);
        pronto();
      }
    };
    servidor.stdout?.on("data", ouvir);
    servidor.stderr?.on("data", ouvir);
    servidor.once("exit", (codigo) => falha(new Error(`O servidor saiu com código ${codigo}:\n${saida}`)));
  });
  return servidor;
}

async function pararServidor(servidor: ChildProcess): Promise<void> {
  if (servidor.exitCode !== null) return;
  await new Promise<void>((fim) => {
    servidor.once("exit", () => fim());
    servidor.kill("SIGTERM");
    setTimeout(() => servidor.kill("SIGKILL"), 5_000).unref();
  });
}

// --- Sessões (login uma vez, fora da medição) -------------------------------------------------------

// Local: `.auditoria-local/sessoes`. Online (`--logado`): uma pasta temporária, apagada ao terminar, para a sessão de uma
// conta de teste online não ficar no disco nem substituir a do seed local.
let pastaDasSessoes = SESSOES;
const arquivoDaSessao = (ator: Ator) => path.join(pastaDasSessoes, `${ator}.json`);

async function entrar(navegador: Browser, base: string, ator: Exclude<Ator, "visitante">, conta: Conta = CONTAS[ator]): Promise<void> {
  const contexto = await navegador.newContext({ ...devices["Pixel 7"], baseURL: base, serviceWorkers: "block" });
  try {
    const pagina = await contexto.newPage();
    await pagina.goto("/entrar");
    await pagina.getByLabel("Email").fill(conta.email);
    await pagina.getByLabel("Senha").fill(conta.senha);
    await pagina.getByRole("button", { name: "Entrar" }).click();
    await pagina.waitForURL((url) => !url.pathname.startsWith("/entrar"), { timeout: 30_000 }).catch(() => {
      // Sem citar email nem senha: o terminal de quem roda pode ser compartilhado.
      throw new Error(`Não foi possível entrar com a conta de ${ator}: confira o email e a senha e se a conta existe e está aprovada.`);
    });
    mkdirSync(pastaDasSessoes, { recursive: true });
    await contexto.storageState({ path: arquivoDaSessao(ator) });
  } finally {
    await contexto.close();
  }
}

async function prepararSessoes(navegador: Browser, base: string, atores: Ator[], contas: ContasDoAmbiente = {}): Promise<void> {
  for (const ator of new Set(atores)) if (ator !== "visitante") await entrar(navegador, base, ator, contas[ator]);
}

// --- Uma visita medida ------------------------------------------------------------------------------

const OBSERVADORES = `
  window.__m = { fcp: null, lcp: null };
  new PerformanceObserver((lista) => {
    for (const e of lista.getEntries()) if (e.name === 'first-contentful-paint') window.__m.fcp = e.startTime;
  }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((lista) => {
    const entradas = lista.getEntries();
    if (entradas.length) window.__m.lcp = entradas[entradas.length - 1].startTime;
  }).observe({ type: 'largest-contentful-paint', buffered: true });
`;

function tamanhoDoArquivo(arquivo: string): number {
  return existsSync(arquivo) ? statSync(arquivo).size : 0;
}

function lerChamadasDesde(arquivo: string, deslocamento: number) {
  if (!existsSync(arquivo)) return [];
  return readFileSync(arquivo).subarray(deslocamento).toString("utf8").split("\n").map(lerRegistro).filter((c) => c !== null);
}

async function novoContexto(navegador: Browser, base: string, ator: Ator, comLimite: boolean): Promise<BrowserContext> {
  const contexto = await navegador.newContext({
    ...devices[PERFIL_PADRAO.dispositivo],
    baseURL: base,
    serviceWorkers: "block",
    ...(ator !== "visitante" ? { storageState: arquivoDaSessao(ator) } : {}),
  });
  // O `tsx` (esbuild) envolve funções nomeadas com um auxiliar `__name` que não existe no navegador e quebraria
  // os `page.evaluate`; defini-lo como identidade na página resolve sem mexer em cada função.
  await contexto.addInitScript("window.__name = window.__name || ((f) => f);");
  const pagina = await contexto.newPage(); // a única página do contexto: quem chama usa `contexto.pages()[0]`
  if (comLimite) {
    // Rede e CPU de celular pelo protocolo do Chrome (o mesmo mecanismo do preset "celular lento" do Lighthouse).
    const cdp = await contexto.newCDPSession(pagina);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: PERFIL_PADRAO.rede.latenciaMs,
      downloadThroughput: (PERFIL_PADRAO.rede.descidaKbps * 1000) / 8,
      uploadThroughput: (PERFIL_PADRAO.rede.subidaKbps * 1000) / 8,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: PERFIL_PADRAO.cpu });
  }
  return contexto;
}

/**
 * A página de PREVIEW da Vercel injeta uma barra de comentários (`vercel.live` e `/.well-known/vercel/`) que não existe em
 * produção nem no servidor local: ficaria como custo do app só no ambiente de desenvolvimento online. Fora da medição.
 */
const ehBarraDaVercel = (url: URL): boolean => url.hostname === "vercel.live" || url.pathname.startsWith("/.well-known/vercel/");

async function visitar(
  navegador: Browser,
  base: string,
  tela: DefinicaoDeTela,
  comChamadas: boolean,
  aoLerChamadas?: (chamadas: Chamada[], origem: number) => void,
): Promise<Visita> {
  const contexto = await novoContexto(navegador, base, tela.ator, true);
  try {
    const pagina = contexto.pages()[0];
    await pagina.route((url) => url.searchParams.has("_rsc") || ehBarraDaVercel(url), (rota) => rota.abort());
    await pagina.addInitScript(OBSERVADORES);

    const deslocamento = comChamadas ? tamanhoDoArquivo(CHAMADAS) : 0;
    await pagina.goto(tela.rota, { waitUntil: "load", timeout: 120_000 });
    await pagina.waitForTimeout(1_000); // o maior elemento visível ainda pode mudar logo após o "load"

    const caminhoFinal = new URL(pagina.url()).pathname;
    if (caminhoFinal !== tela.rota) {
      throw new Error(`${tela.id}: a página abriu em ${caminhoFinal} em vez de ${tela.rota} (sessão inválida ou redirecionamento)`);
    }

    const m = await pagina.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
      const recursos = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).filter(
        (r) => !r.name.includes("_rsc=") && !r.name.includes("vercel.live") && !r.name.includes("/.well-known/vercel/") && r.startTime <= nav.loadEventEnd,
      );
      const soma = (lista: PerformanceResourceTiming[]) => lista.reduce((total, r) => total + r.transferSize, 0);
      const mm = (window as unknown as { __m: { fcp: number | null; lcp: number | null } }).__m;
      return {
        origem: performance.timeOrigin,
        ttfb: nav.responseStart,
        fimDoDocumento: nav.responseEnd,
        carga: nav.loadEventEnd,
        fcp: mm.fcp,
        lcp: mm.lcp,
        requisicoes: recursos.length + 1,
        bytes: nav.transferSize + soma(recursos),
        bytesJs: soma(recursos.filter((r) => r.initiatorType === "script" || /\.js(\?|$)/.test(r.name))),
      };
    });

    const visita: Visita = { ttfb: m.ttfb, fcp: m.fcp, lcp: m.lcp, carga: m.carga, requisicoes: m.requisicoes, bytes: m.bytes, bytesJs: m.bytesJs };
    if (comChamadas) {
      const janela = { inicio: m.origem, fim: m.origem + m.fimDoDocumento };
      const naPagina = naJanela(lerChamadasDesde(CHAMADAS, deslocamento), janela);
      visita.chamadas = resumirChamadas(naPagina);
      aoLerChamadas?.(naPagina, janela.inicio);
    }
    return visita;
  } finally {
    await contexto.close();
  }
}

// --- Medição local ----------------------------------------------------------------------------------

type Amostras = Map<string, Visita[]>; // chave: `${tela}.${estado}`

function acumular(amostras: Amostras, tela: string, estado: Estado, visita: Visita) {
  const chave = `${tela}.${estado}`;
  amostras.set(chave, [...(amostras.get(chave) ?? []), visita]);
}

async function medirLocal(opcoes: Opcoes): Promise<void> {
  urlDoSupabaseLocal(); // trava: só o Supabase LOCAL
  if (!existsSync(path.join(RAIZ, ".next", "BUILD_ID"))) throw new Error("Não há build de produção. Rode `npm run build` antes (com o servidor de desenvolvimento parado).");
  if (await portaOcupada(opcoes.porta)) throw new Error(`A porta ${opcoes.porta} está ocupada. Pare o servidor (o de desenvolvimento e o de produção compartilham a pasta .next).`);

  const telas = TELAS.filter((t) => !opcoes.telas || opcoes.telas.includes(t.id));
  const base = `http://localhost:${opcoes.porta}`;
  const navegador = await chromium.launch();
  const amostras: Amostras = new Map();

  try {
    // Partida de preparação (não medida): só para entrar com as contas do seed e guardar as sessões.
    let servidor = await subirServidor(opcoes.porta, false);
    await prepararSessoes(navegador, base, telas.map((t) => t.ator));
    await pararServidor(servidor);

    rmSync(CHAMADAS, { force: true });
    for (let partida = 0; partida < opcoes.partidas; partida++) {
      servidor = await subirServidor(opcoes.porta, true);
      try {
        await fetch(`${base}/termos`); // aquecimento: ver o cabeçalho deste arquivo
        for (const tela of ordemDaPartida(telas, partida)) {
          acumular(amostras, tela.id, "fria", await visitar(navegador, base, tela, true));
          for (let i = 0; i < opcoes.quentes; i++) acumular(amostras, tela.id, "quente", await visitar(navegador, base, tela, true));
          process.stderr.write(`\rpartida ${partida + 1}/${opcoes.partidas}: ${tela.id.padEnd(16)}`);
        }
      } finally {
        await pararServidor(servidor);
      }
    }
    process.stderr.write("\n");
  } finally {
    await navegador.close();
  }

  const ambiente = "local-producao";
  if (opcoes.saida) {
    const medicoes = [...amostras].flatMap(([chave, visitas]) => {
      const [tela, estado] = chave.split(".") as [string, Estado];
      return medicoesDeTela(tela, estado, visitas, { ambiente });
    });
    const perfil = criarPerfil(
      {
        node: process.versions.node,
        next: versaoDe("next"),
        playwright: versaoDe("@playwright/test"),
        supabaseCli: versaoDe("supabase"),
        massa: lerMassa(),
        data: new Date().toISOString().slice(0, 10),
      },
      opcoes.partidas,
    );
    gravarMedicoes(path.resolve(RAIZ, opcoes.saida), medicoes, perfil);
    console.error(`${medicoes.length} medições gravadas em ${opcoes.saida}.`);
  }
  resumoNaTela(amostras);
}

function versaoDe(pacote: string): string {
  return (JSON.parse(readFileSync(path.join(RAIZ, "node_modules", pacote, "package.json"), "utf8")) as { version: string }).version;
}

function resumoNaTela(amostras: Amostras): void {
  console.log("tela.estado                 n   ttfb    fcp    lcp  carga  req   KB   chamadas(total/seq/rep)");
  for (const [chave, visitas] of amostras) {
    const m = (f: (v: Visita) => number | null) => Math.round(mediana(visitas.map(f).filter((x): x is number => x !== null)));
    const ch = visitas[0].chamadas ? `${m((v) => v.chamadas!.total)}/${m((v) => v.chamadas!.sequenciais)}/${m((v) => v.chamadas!.repetidas)}` : "-";
    console.log(
      `${chave.padEnd(26)} ${String(visitas.length).padStart(2)} ${String(m((v) => v.ttfb)).padStart(6)} ${String(m((v) => v.fcp)).padStart(6)} ${String(m((v) => v.lcp)).padStart(6)} ${String(m((v) => v.carga)).padStart(6)} ${String(m((v) => v.requisicoes)).padStart(4)} ${String(Math.round(m((v) => v.bytes) / 1024)).padStart(4)}   ${ch}`,
    );
  }
}

// --- Detalhe das chamadas de cada tela (uma visita por tela) -----------------------------------------

/**
 * Para ENTENDER (não para medir): uma visita por tela, mostrando cada chamada ao Supabase na ordem, com o
 * início relativo ao começo da requisição da página e a duração. É a base das fichas de achado sobre
 * chamadas em fila ou repetidas. Só mostra método e caminho (o registrador nunca guarda corpo nem token).
 */
async function detalharChamadas(opcoes: Opcoes): Promise<void> {
  urlDoSupabaseLocal();
  if (!existsSync(path.join(RAIZ, ".next", "BUILD_ID"))) throw new Error("Não há build de produção. Rode `npm run build` antes.");
  if (await portaOcupada(opcoes.porta)) throw new Error(`A porta ${opcoes.porta} está ocupada. Pare o servidor.`);

  const telas = TELAS.filter((t) => !opcoes.telas || opcoes.telas.includes(t.id));
  const base = `http://localhost:${opcoes.porta}`;
  const navegador = await chromium.launch();
  try {
    let servidor = await subirServidor(opcoes.porta, false);
    await prepararSessoes(navegador, base, telas.map((t) => t.ator));
    await pararServidor(servidor);

    rmSync(CHAMADAS, { force: true });
    servidor = await subirServidor(opcoes.porta, true);
    try {
      await fetch(`${base}/termos`);
      for (const tela of telas) {
        await visitar(navegador, base, tela, true); // a primeira visita da tela (fria) não entra na lista
        await visitar(navegador, base, tela, true, (chamadas, origem) => {
          console.log(`\n## ${tela.id}  (${tela.rota})`);
          for (const c of [...chamadas].sort((a, b) => a.inicio - b.inicio)) {
            console.log(`  +${String(Math.round(c.inicio - origem)).padStart(4)} ms  ${String(Math.round(c.fim - c.inicio)).padStart(4)} ms  ${c.metodo.padEnd(4)} ${c.caminho.slice(0, 150)}`);
          }
        });
      }
    } finally {
      await pararServidor(servidor);
    }
  } finally {
    await navegador.close();
  }
}

// --- Medição em produção (sem login) ----------------------------------------------------------------

async function medirProducao(opcoes: Opcoes): Promise<void> {
  const base = opcoes.producao!;
  if (!opcoes.estado) throw new Error("Em produção, informe --estado fria ou quente.");
  if (opcoes.visitas > 7) throw new Error("Em produção, no máximo ~7 acessos por tela por sessão de medição.");
  // Sem `--logado`, só as telas sem login. Com ele, as variáveis de ambiente são conferidas ANTES de abrir o navegador.
  let telas = TELAS.filter((t) => (t.producao || opcoes.logado) && (!opcoes.telas || opcoes.telas.includes(t.id)));
  const contas = opcoes.logado ? contasDoAmbiente(telas.map((t) => t.ator), process.env) : {};
  if (opcoes.logado) telas = telas.map((t) => ({ ...t, rota: rotaNoAmbiente(t.rota, LOUVOR, process.env) }));
  const pastaTemporaria = opcoes.logado ? mkdtempSync(path.join(os.tmpdir(), "imbutanta-sessoes-")) : undefined;
  if (pastaTemporaria) pastaDasSessoes = pastaTemporaria;
  const navegador = await chromium.launch();
  const amostras: Amostras = new Map();
  try {
    if (opcoes.logado) await prepararSessoes(navegador, base, telas.map((t) => t.ator), contas);
    // Uma rodada visita cada tela uma vez; a espera vem ANTES de cada rodada, para cada visita "fria" ter ficado sem acesso.
    for (let rodada = 0; rodada < opcoes.visitas; rodada++) {
      if (opcoes.esperaMin > 0) await new Promise((resolver) => setTimeout(resolver, opcoes.esperaMin * 60_000));
      for (const tela of telas) acumular(amostras, tela.id, opcoes.estado, await visitar(navegador, base, tela, false));
    }
  } finally {
    await navegador.close();
    if (pastaTemporaria) rmSync(pastaTemporaria, { recursive: true, force: true });
  }
  if (opcoes.saida) {
    // Produção tem limite de acessos: aceita amostra pequena, e a nota diz que ela é pequena.
    const minimo = Math.min(opcoes.visitas, 5);
    const medicoes = [...amostras].flatMap(([chave, visitas]) => {
      const [tela, estado] = chave.split(".") as [string, Estado];
      return medicoesDeTela(tela, estado, visitas, { ambiente: opcoes.rotulo, minimo, prefixo: `${opcoes.rotulo}.tela` });
    });
    gravarMedicoes(path.resolve(RAIZ, opcoes.saida), medicoes);
    console.error(`${medicoes.length} medições de produção gravadas em ${opcoes.saida}.`);
  }
  resumoNaTela(amostras);
}

// --- Caracterização (texto das telas) ---------------------------------------------------------------

const PAGINAS: { ator: Ator; rota: string }[] = [
  ...["/entrar", "/cadastrar", "/recuperar-senha", "/informativos-publicos", `/informativos-publicos/${INFORMATIVO_PUBLICO}`, "/privacidade", "/termos"].map((rota) => ({ ator: "visitante" as const, rota })),
  ...["/inicio", "/minhas-escalas", "/disponibilidade", "/informativos", "/meus-ministerios", "/conta", "/pedidos-de-troca", "/ministerios"].map((rota) => ({ ator: "membro" as const, rota })),
  ...["/inicio", `/ministerios/${LOUVOR}`, `/ministerios/${LOUVOR}/escalas`, `/ministerios/${LOUVOR}/disponibilidade`, `/ministerios/${LOUVOR}/funcoes`, `/ministerios/${LOUVOR}/louvor`, `/ministerios/${LOUVOR}/louvor/regras`, `/ministerios/${LOUVOR}/louvor/cadastros`, `/ministerios/${LOUVOR}/louvor/limitacoes`, `/ministerios/${LOUVOR}/louvor/gerar`, "/informativos", "/informativos/gerenciar"].map((rota) => ({ ator: "lider" as const, rota })),
  ...["/inicio", "/ministerios", "/aprovacoes", "/usuarios", "/informativos", "/informativos/gerenciar", "/informativos/arquivados", "/minhas-escalas", "/disponibilidade", "/conta"].map((rota) => ({ ator: "admin" as const, rota })),
];

type Pagina = { ator: Ator; rota: string; status: number | null; caminhoFinal: string; texto: string; links: string };

// Elementos do próprio Next (indicador de desenvolvimento, anunciador de rota): fora da conta pelo nome.
const SELETOR_DE_RUIDO = "script,style,noscript,nextjs-portal,next-route-announcer,[data-nextjs-toast],#__next-build-watcher";
const DATA_FIXA = new Date("2026-12-04T15:00:00Z");

async function lerPagina(navegador: Browser, base: string, alvo: { ator: Ator; rota: string }): Promise<Pagina> {
  const contexto = await novoContexto(navegador, base, alvo.ator, false);
  try {
    const pagina = contexto.pages()[0];
    await contexto.clock.setFixedTime(DATA_FIXA); // textos que dependem de "agora" no navegador não oscilam
    const resposta = await pagina.goto(alvo.rota, { waitUntil: "load", timeout: 60_000 });
    await pagina.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined);
    const lido = await pagina.evaluate((seletor) => {
      document.querySelectorAll(seletor).forEach((e) => e.remove());
      return {
        texto: document.body.innerText,
        links: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href") ?? "").join("\n"),
      };
    }, SELETOR_DE_RUIDO);
    return {
      ator: alvo.ator,
      rota: alvo.rota,
      status: resposta?.status() ?? null,
      caminhoFinal: new URL(pagina.url()).pathname,
      texto: limparTexto(lido.texto),
      links: lido.links,
    };
  } finally {
    await contexto.close();
  }
}

const arquivoDaPagina = (p: { ator: string; rota: string }) => path.join(CARACTERIZACAO, `${p.ator}__${p.rota.replace(/[^a-zA-Z0-9]+/g, "_")}.json`);

async function caracterizar(opcoes: Opcoes): Promise<void> {
  urlDoSupabaseLocal();
  if (!existsSync(path.join(RAIZ, ".next", "BUILD_ID"))) throw new Error("Não há build de produção. Rode `npm run build` antes.");
  if (await portaOcupada(opcoes.porta)) throw new Error(`A porta ${opcoes.porta} está ocupada. Pare o servidor.`);

  const base = `http://localhost:${opcoes.porta}`;
  const navegador = await chromium.launch();
  const servidor = await subirServidor(opcoes.porta, false);
  let diferentes = 0;
  try {
    await prepararSessoes(navegador, base, PAGINAS.map((p) => p.ator));
    mkdirSync(CARACTERIZACAO, { recursive: true });
    for (const alvo of PAGINAS) {
      const atual = await lerPagina(navegador, base, alvo);
      const arquivo = arquivoDaPagina(alvo);
      if (!opcoes.comparar) {
        writeFileSync(arquivo, `${JSON.stringify(atual, null, 2)}\n`);
        console.log(`gravada  ${alvo.ator.padEnd(9)} ${alvo.rota}  (status ${atual.status}, ${atual.texto.split("\n").length} linhas)`);
        continue;
      }
      if (!existsSync(arquivo)) {
        diferentes++;
        console.log(`FALTA    ${alvo.ator.padEnd(9)} ${alvo.rota}: não há texto gravado (rode --texto antes)`);
        continue;
      }
      const salvo = JSON.parse(readFileSync(arquivo, "utf8")) as Pagina;
      const dTexto = compararTexto(salvo.texto, atual.texto);
      const dLinks = compararTexto(salvo.links, atual.links);
      const mudouFinal = salvo.caminhoFinal !== atual.caminhoFinal || salvo.status !== atual.status;
      if (dTexto.igual && dLinks.igual && !mudouFinal) {
        console.log(`igual    ${alvo.ator.padEnd(9)} ${alvo.rota}`);
        continue;
      }
      diferentes++;
      console.log(`DIFERENTE ${alvo.ator.padEnd(8)} ${alvo.rota}`);
      if (mudouFinal) console.log(`   destino/status: ${salvo.caminhoFinal} (${salvo.status}) → ${atual.caminhoFinal} (${atual.status})`);
      for (const l of dTexto.removidas.slice(0, 5)) console.log(`   - ${l}`);
      for (const l of dTexto.adicionadas.slice(0, 5)) console.log(`   + ${l}`);
      if (dTexto.soNaOrdem) console.log("   (as mesmas linhas, em outra ordem)");
      if (!dLinks.igual) console.log(`   links: +${dLinks.adicionadas.length} -${dLinks.removidas.length}`);
    }
  } finally {
    await navegador.close();
    await pararServidor(servidor);
  }
  if (opcoes.comparar) {
    console.log(diferentes === 0 ? `\nCaracterização: IGUAL em ${PAGINAS.length} telas.` : `\nCaracterização: ${diferentes} tela(s) diferente(s) ou sem registro.`);
    process.exitCode = diferentes === 0 ? 0 : 1;
  }
}

// --- Entrada ----------------------------------------------------------------------------------------

async function principal(): Promise<void> {
  const opcoes = lerOpcoes(process.argv.slice(2));
  if (opcoes.logado && !opcoes.producao) throw new Error("--logado só vale com --producao <url> (o local já entra com as contas do seed).");
  if (opcoes.producao) return medirProducao(opcoes);
  if (opcoes.chamadas) return detalharChamadas(opcoes);
  if (opcoes.texto) return caracterizar(opcoes);
  return medirLocal(opcoes);
}

principal().catch((erro) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
});
