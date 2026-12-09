// T085 (CS-007): com 200 estudos publicados (metade com capa), a lista fica utilizável em até 3 s com 10 itens e "Carregar mais"
// traz os seguintes; e um estudo com 20 fotos e 3 vídeos mostra o texto legível em até 3 s, sem pedir nenhuma foto antes de
// rolar até ela. A REDE é limitada como a de um celular comum (o mesmo perfil de `scripts/auditoria/`: 1,6 Mbps de descida,
// 750 kbps de subida e 150 ms de ida e volta). Só dados fictícios.
// O orçamento de 3 s vale para o servidor de PRODUÇÃO (o do CI: `npm run start`); o servidor de desenvolvimento, que
// compila ao navegar e serve pacotes sem minificar, ganha folga e só informa o tempo (a medição que vale vai para o PR).
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, criarEstudosEmLote, limparEstudos } from "./ajuda/estudos";
import { criarPessoa, type Pessoa } from "./ajuda/informativos";
import { PERFIL_PADRAO } from "../../scripts/auditoria/lib/perfil";

const sufixo = `${Date.now()}`.slice(-8);
const ORCAMENTO_MS = process.env.CI ? 3000 : 15_000;
let leitor: Pessoa;

test.beforeAll(async () => {
  test.setTimeout(180_000);
  await limparEstudos();
  leitor = await criarPessoa("LeitorDesempenho", sufixo);
  await criarEstudosEmLote(200, `Estudo de desempenho ${sufixo}`);
});

/** Limita a rede como um celular comum e esvazia o cache, para a medição ser de uma visita nova. */
async function limitarRede(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.clearBrowserCache");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: PERFIL_PADRAO.rede.latenciaMs,
    downloadThroughput: (PERFIL_PADRAO.rede.descidaKbps * 1000) / 8,
    uploadThroughput: (PERFIL_PADRAO.rede.subidaKbps * 1000) / 8,
  });
}

test("a lista abre em até 3 s com 10 itens, e Carregar mais traz os seguintes", async ({ page }) => {
  test.setTimeout(120_000);
  await entrarCom(page, leitor.email);
  await page.goto("/estudos"); // aquece (no servidor de desenvolvimento, compila a rota)
  const itens = page.getByRole("link", { name: new RegExp(`Estudo de desempenho ${sufixo} \\d{3}`) });
  await expect(itens).toHaveCount(10);

  await limitarRede(page);
  const inicio = Date.now();
  await page.goto("/estudos");
  await expect(itens).toHaveCount(10);
  const ms = Date.now() - inicio;
  console.log(`[estudos] lista com 200 publicados, rede de celular: 10 itens em ${ms} ms`);
  expect(ms).toBeLessThanOrEqual(ORCAMENTO_MS);

  await page.getByRole("link", { name: "Carregar mais" }).click();
  await expect(itens).toHaveCount(20);
  await expect(page.getByRole("link", { name: new RegExp(`Estudo de desempenho ${sufixo} 011`) })).toBeVisible();
});

test("estudo com 20 fotos e 3 vídeos: o texto abre em até 3 s e as fotos só são pedidas ao rolar até elas", async ({ page }) => {
  test.setTimeout(120_000);
  const paragrafo = "Parágrafo fictício do estudo, com texto bastante para ocupar espaço na tela do celular e empurrar as fotos para baixo. ";
  const longo = Array.from({ length: 8 }, (_, i) => `${paragrafo.repeat(4)} (${i + 1})`).join("\n\n");
  const fotos = (de: number, ate: number) => Array.from({ length: ate - de + 1 }, (_, i) => ({ descricao: `Foto fictícia ${de + i}` }));
  const id = (
    await criarEstudoDireto({
      escopo: null,
      titulo: `Estudo pesado ${sufixo}`,
      blocos: [
        { tipo: "texto", texto: `Primeiro texto do estudo pesado. ${longo}` },
        { tipo: "video", comPrevia: true, videoTitulo: "Primeiro vídeo" },
        { tipo: "texto", texto: longo },
        { tipo: "video", comPrevia: true, videoTitulo: "Segundo vídeo" },
        { tipo: "texto", texto: longo },
        { tipo: "video", comPrevia: true, videoTitulo: "Terceiro vídeo" },
        { tipo: "texto", texto: longo },
        { tipo: "texto", texto: longo },
        { tipo: "fotos", fotos: fotos(1, 10) },
        { tipo: "texto", texto: longo },
        { tipo: "fotos", fotos: fotos(11, 20) },
      ],
    })
  ).id;

  await entrarCom(page, leitor.email);
  await page.goto(`/estudos/${id}`); // aquece
  await expect(page.getByRole("heading", { level: 1, name: `Estudo pesado ${sufixo}` })).toBeVisible();

  await limitarRede(page);
  const pedidosDeFoto: string[] = [];
  page.on("request", (r) => {
    if (/\/estudos\/[0-9a-f-]{36}\/imagem\//.test(r.url())) pedidosDeFoto.push(r.url());
  });
  const inicio = Date.now();
  await page.goto(`/estudos/${id}`);
  await expect(page.getByText("Primeiro texto do estudo pesado.")).toBeVisible();
  const ms = Date.now() - inicio;
  console.log(`[estudos] estudo com 20 fotos e 3 vídeos, rede de celular: texto legível em ${ms} ms`);
  expect(ms).toBeLessThanOrEqual(ORCAMENTO_MS);

  // as 20 fotos estão abaixo de muita rolagem: nenhuma foi pedida (a de bloco é a segunda parte do caminho `/imagem/<id>`)
  await page.waitForLoadState("networkidle"); // espera a página terminar de pedir o que vai pedir (sem tempo fixo)
  const fotosPedidas = await page.evaluate(() =>
    performance.getEntriesByType("resource").filter((e) => /\/imagem\//.test(e.name) && !e.name.includes("t=miniatura")).length,
  );
  const previasDeVideo = 3; // as prévias dos vídeos (têm `loading="lazy"` também, mas ficam mais perto do topo)
  expect(fotosPedidas - Math.min(previasDeVideo, fotosPedidas), `fotos pedidas antes de rolar: ${pedidosDeFoto.join(", ")}`).toBeLessThanOrEqual(0);

  // ao rolar até o fim, as fotos passam a ser pedidas
  await page.getByAltText("Foto fictícia 20").scrollIntoViewIfNeeded();
  await expect.poll(() => pedidosDeFoto.length, { timeout: 30_000 }).toBeGreaterThan(previasDeVideo);
});
