// T019 (CS-002 da 008): com 200 públicos (metade com imagem), a primeira dezena fica utilizável em até 3 s e a
// segunda visita não baixa de novo as miniaturas (cache do navegador). Orçamento FOLGADO de propósito.
import { expect, test } from "@playwright/test";
import { criarInformativosPublicosEmLote, limparInformativos } from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-6);
const TOTAL = 200;

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeAll(async () => {
  test.setTimeout(120_000);
  await limparInformativos();
  await criarInformativosPublicosEmLote(TOTAL, `Desemp ${sufixo}`, { texto: `Texto longo. ${"Frase fictícia para encher o texto. ".repeat(80)}` });
});

test("a primeira dezena abre em até 3 s e a segunda visita reaproveita as miniaturas", async ({ page }) => {
  const itens = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: new RegExp(`Desemp ${sufixo}`) }) });
  const inicio = Date.now();
  await page.goto("/informativos-publicos");
  await expect(itens).toHaveCount(10);
  const ms = Date.now() - inicio;
  console.log(`[informativos-publicos] lista com ${TOTAL} públicos: 10 itens em ${ms} ms`);
  expect(ms).toBeLessThanOrEqual(3000);
  await page.waitForLoadState("networkidle");

  // 2ª visita: as miniaturas (cache público de 60 s no navegador) são servidas do cache, sem voltar à rede.
  // O evento "request" do Playwright dispara mesmo para o que vem do cache; por isso lemos o protocolo do navegador.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  const pedidas = new Map<string, string>(); // idDaRequisicao -> url
  const doCache = new Set<string>();
  cdp.on("Network.requestWillBeSent", (e) => {
    if (e.request.url.includes("/imagem?t=miniatura")) pedidas.set(e.requestId, e.request.url);
  });
  cdp.on("Network.requestServedFromCache", (e) => doCache.add(e.requestId));
  cdp.on("Network.responseReceived", (e) => {
    if (e.response.fromDiskCache || e.response.fromPrefetchCache) doCache.add(e.requestId);
  });
  await page.goto("/informativos-publicos");
  await expect(itens).toHaveCount(10);
  await page.waitForLoadState("networkidle");
  expect(pedidas.size, "a página pediu as miniaturas").toBeGreaterThan(0);
  const daRede = [...pedidas.keys()].filter((id) => !doCache.has(id));
  expect(daRede, "miniaturas que foram à rede na 2ª visita").toHaveLength(0);
});
