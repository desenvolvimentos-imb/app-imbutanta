// 030 / T014: valida no NAVEGADOR REAL (Chromium) o wrapper de IndexedDB de `src/lib/biblia/armazenamento.ts`, que os unitários só cobrem com banco em
// memória. O módulo é empacotado com esbuild e injetado numa página pública; roda: transação atômica (aborta sem escrever), download com conferência
// (pronto só depois de tamanho e digest), estado pessoal com fila (dono, geração, troca de conta) e limpeza total. Dados e "versículos" FICTÍCIOS.
import { build } from "esbuild";
import { expect, test } from "@playwright/test";

let pacote = "";
test.beforeAll(async () => {
  const r = await build({ entryPoints: ["src/lib/biblia/armazenamento.ts"], bundle: true, write: false, format: "iife", globalName: "Arm", platform: "browser", target: "es2022" });
  pacote = r.outputFiles[0].text;
});

test("IndexedDB real: transação atômica, download conferido, fila pessoal por dono/geração e limpeza", async ({ page }) => {
  await page.goto("/privacidade"); // página pública, mesma origem
  await page.addScriptTag({ content: pacote });
  const r = await page.evaluate(async () => {
    const A = (window as unknown as { Arm: typeof import("../../src/lib/biblia/armazenamento") }).Arm;
    const out: Record<string, unknown> = {};
    const hash = async (t: string) => `sha256-${[...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("")}`;

    // 1. Corpus público: parte adulterada nunca vira "pronto"; parte íntegra vira.
    const pub = await A.abrirPublico();
    const texto = "texto ficticio do capitulo um";
    const arq = [{ caminho: "livro-a/1.json", bytes: new TextEncoder().encode(texto).length, digest: await hash(texto) }];
    await A.iniciarDownload(pub, "teste-a", "r1", { nome: "Teste" }, arq);
    await A.gravarParte(pub, "teste-a", "r1", "livro-a/1.json", "texto adulterado");
    out.adulterada = (await A.concluirDownload(pub, "teste-a", "r1")).ok;
    out.estadoAdulterada = (await A.lerRegistro(pub, "teste-a", "r1"))?.estado;
    await A.iniciarDownload(pub, "teste-a", "r1", { nome: "Teste" }, arq);
    await A.gravarParte(pub, "teste-a", "r1", "livro-a/1.json", texto);
    out.integra = (await A.concluirDownload(pub, "teste-a", "r1")).ok;
    out.lida = await A.lerParte(pub, "teste-a", "r1", "livro-a/1.json");
    await A.gravarPreferenciaVisitante(pub, "teste-a");
    out.prefVisitante = await A.lerPreferenciaVisitante(pub);

    // 2. Pessoal: dono/geração, ação+fila numa transação, troca de conta descarta tudo.
    const pes = await A.abrirPessoal();
    const e1 = await A.entrarPessoal(pes, "pessoa-1", "g1");
    out.entrou = e1.ok && e1.reiniciado;
    const acao = await A.registrarAcao(pes, "pessoa-1", "g1", (seq) => ({ id: "op-1", tipo: "definir_marcacao", momento: 1000, sequencia: seq, versao: "teste-a", livro: "livro-a", capitulo: 1, versiculo: 1, marcada: true }));
    out.acao = acao.ok;
    const l1 = await A.lerPessoal(pes, "pessoa-1", "g1");
    out.fila = l1.ok ? l1.dados.fila.length : -1;
    out.marcada = l1.ok ? l1.dados.estado.marcacoes.get("teste-a|livro-a|1|1")?.marcada : null;
    out.outraGeracao = (await A.lerPessoal(pes, "pessoa-1", "g2")).ok;
    out.visitante = (await A.registrarAcao(pes, null, "g1", (s) => ({ id: "x", tipo: "definir_preferencia", momento: 1, sequencia: s, versao: "teste-a" }))).ok;
    const e2 = await A.entrarPessoal(pes, "pessoa-2", "g9");
    out.trocaDeConta = e2.ok && e2.reiniciado && e2.dados.fila.length === 0 && e2.dados.estado.marcacoes.size === 0;
    await A.registrarAcao(pes, "pessoa-2", "g9", (seq) => ({ id: "op-2", tipo: "definir_posicao", momento: 2000, sequencia: seq, versao: "teste-a", livro: "livro-a", capitulo: 1 }));
    out.removida = (await A.removerDaFila(pes, "pessoa-2", "g9", new Set(["op-2"]))).ok;
    out.filaVazia = ((await A.lerPessoal(pes, "pessoa-2", "g9")) as { ok: true; dados: { fila: unknown[] } }).dados.fila.length;

    // 3. Limpeza total: o banco pessoal some; o corpus público fica.
    out.limpou = (await A.limparPessoal(pes)).ok;
    const nomes = (await indexedDB.databases()).map((d) => d.name);
    out.bancos = nomes.filter((n) => n?.startsWith("imbutanta-biblia")).sort();
    return out;
  });
  expect(r.adulterada).toBe(false);
  expect(r.estadoAdulterada).toBe("invalido");
  expect(r.integra).toBe(true);
  expect(r.lida).toBe("texto ficticio do capitulo um");
  expect(r.prefVisitante).toBe("teste-a");
  expect(r.entrou).toBe(true);
  expect(r.acao).toBe(true);
  expect(r.fila).toBe(1);
  expect(r.marcada).toBe(true);
  expect(r.outraGeracao).toBe(false);
  expect(r.visitante).toBe(false);
  expect(r.trocaDeConta).toBe(true);
  expect(r.removida).toBe(true);
  expect(r.filaVazia).toBe(0);
  expect(r.limpou).toBe(true);
  expect(r.bancos).toEqual(["imbutanta-biblia-publico"]);
});
