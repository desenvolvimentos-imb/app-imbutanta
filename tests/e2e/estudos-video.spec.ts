// T061 (História 4 da 010): vídeos do YouTube no estudo, do lado do autor e do leitor, no celular, contra o servidor FALSO de
// YouTube (`tests/e2e/apoio/youtube-falso.ts`): o servidor do app consulta o falso, nunca a internet. O player (iframe) é
// interceptado no navegador para a rede de verdade não entrar no teste. Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos } from "./ajuda/estudos";
import { criarMinisterio, criarPessoa, vincular, type Pessoa } from "./ajuda/informativos";
import { linkDoVideo, mudarVideoFalso, requisicoesAoYoutubeFalso, restaurarVideosFalsos, VIDEO } from "./ajuda/youtube";

const sufixo = `${Date.now()}`.slice(-8);
let lx: Pessoa, px: Pessoa, py: Pessoa;
let X: { id: string; nome: string };
const MENSAGEM_LINK = "Use um link de vídeo do YouTube, como https://youtu.be/…";

test.beforeAll(async () => {
  await limparEstudos();
  lx = await criarPessoa("LxVid", sufixo);
  px = await criarPessoa("PxVid", sufixo);
  py = await criarPessoa("PyVid", sufixo);
  X = await criarMinisterio(`Ministério X Vídeo ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(px.id, X.id, "participante");
});

test.beforeEach(async () => {
  await restaurarVideosFalsos();
});

/** O player real não entra no teste: o pedido do `<iframe>` é atendido aqui. */
async function interceptarPlayer(page: Page) {
  await page.route(/https:\/\/www\.youtube-nocookie\.com\/.*/, (rota) =>
    rota.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>player falso</title><p>player falso</p>" }),
  );
}

async function novoEstudoComVideo(page: Page) {
  await page.goto("/estudos/gerenciar/novo");
  await page.getByRole("button", { name: "Adicionar vídeo" }).click();
}
const campoLink = (page: Page) => page.getByLabel(/^Link do vídeo do YouTube/);
const verificar = (page: Page) => page.getByRole("button", { name: /^Verific/ });

test.describe("autor", () => {
  test("link de outro site, de canal e texto que não é link são recusados com a mensagem fixa", async ({ page }) => {
    await entrarCom(page, lx.email);
    await novoEstudoComVideo(page);
    for (const entrada of ["https://vimeo.com/123456789", "https://www.youtube.com/@canalqualquer", "isto não é um link", "http://youtu.be/dQw4w9WgXcQ"]) {
      await campoLink(page).fill(entrada);
      await verificar(page).click();
      await expect(page.getByText(MENSAGEM_LINK)).toBeVisible();
      await expect(page.getByTestId("video-verificado")).toHaveCount(0);
    }
  });

  test("link válido (formatos diferentes) preenche o título e mostra a prévia antes de salvar", async ({ page }) => {
    await entrarCom(page, lx.email);
    await novoEstudoComVideo(page);
    for (const formato of ["completo", "curto", "shorts", "embed"] as const) {
      await campoLink(page).fill(linkDoVideo(VIDEO.OK1, formato));
      await verificar(page).click();
      await expect(page.getByLabel("Título do vídeo")).toHaveValue(`Vídeo fictício ${VIDEO.OK1}`);
      await expect(page.getByTestId("video-verificado").getByRole("img")).toBeVisible();
    }
  });

  test("vídeo inexistente, não incorporável e sem resposta mostram cada um a sua mensagem e não deixam adicionar", async ({ page }) => {
    await entrarCom(page, lx.email);
    await novoEstudoComVideo(page);
    const casos: [string, string][] = [
      [VIDEO.NAO_ENCONTRADO, "Não encontramos esse vídeo ou ele não permite ser exibido em outros sites."],
      [VIDEO.NAO_INCORPORAVEL, "Não encontramos esse vídeo ou ele não permite ser exibido em outros sites."],
      [VIDEO.SEM_RESPOSTA, "Não foi possível verificar o vídeo agora. Tente de novo em instantes."],
    ];
    for (const [id, mensagem] of casos) {
      await campoLink(page).fill(linkDoVideo(id));
      await verificar(page).click();
      await expect(page.getByText(mensagem)).toBeVisible();
      await expect(page.getByTestId("video-verificado")).toHaveCount(0);
    }
    // sem verificar, não salva
    await page.getByLabel("Título", { exact: true }).fill("Estudo com vídeo recusado");
    await page.getByLabel("Resumo", { exact: true }).fill("Resumo.");
    await page.getByRole("button", { name: "Salvar e ver a prévia" }).click();
    await expect(page.getByTestId("bloco-editor").getByRole("alert").filter({ hasText: "Bloco 1 (vídeo)" })).toBeVisible(); // junto do bloco (e também no topo)
    await expect(page).toHaveURL(/\/estudos\/gerenciar\/novo/);
  });

  test("título do vídeo vazio recusa ao salvar; trocar o link atualiza a prévia", async ({ page }) => {
    await entrarCom(page, lx.email);
    await novoEstudoComVideo(page);
    await page.getByLabel("Título", { exact: true }).fill("Estudo de vídeo");
    await page.getByLabel("Resumo", { exact: true }).fill("Resumo.");
    await campoLink(page).fill(linkDoVideo(VIDEO.OK1));
    await verificar(page).click();
    await page.getByLabel("Título do vídeo").fill("");
    await page.getByRole("button", { name: "Salvar e ver a prévia" }).click();
    await expect(page.getByTestId("bloco-editor").getByRole("alert").filter({ hasText: "informe o título do vídeo" })).toBeVisible();

    // trocar o link desfaz a verificação; verificar de novo traz o outro vídeo
    await campoLink(page).fill(linkDoVideo(VIDEO.OK2, "curto"));
    await expect(page.getByTestId("video-verificado")).toHaveCount(0);
    await verificar(page).click();
    await expect(page.getByLabel("Título do vídeo")).toHaveValue(`Vídeo fictício ${VIDEO.OK2}`);
  });

  test("sem a imagem maxresdefault o vídeo ainda é verificado (usa a menor); salvar guarda a prévia no estudo", async ({ page }) => {
    await entrarCom(page, lx.email);
    await novoEstudoComVideo(page);
    await page.getByLabel("Título", { exact: true }).fill(`Vídeo salvo ${sufixo}`);
    await page.getByLabel("Resumo", { exact: true }).fill("Resumo.");
    await campoLink(page).fill(linkDoVideo(VIDEO.SEM_MAXRES));
    await verificar(page).click();
    await expect(page.getByTestId("video-verificado").getByRole("img")).toBeVisible();
    await page.getByRole("button", { name: "Salvar e ver a prévia" }).click();
    await page.waitForURL(/\/visualizar/);
    await expect(page.getByTestId("bloco-video")).toContainText(`Vídeo fictício ${VIDEO.SEM_MAXRES}`);
    await expect(page.getByTestId("bloco-video").getByRole("button", { name: /^Assistir/ })).toBeVisible();
    // a prévia guardada pelo app aparece (rota de imagem protegida), e é o servidor quem falou com o "YouTube"
    const imagem = page.getByTestId("bloco-video").locator("img");
    await expect(imagem).toHaveAttribute("src", /\/estudos\/[0-9a-f-]{36}\/imagem\/[0-9a-f-]{36}\?t=leitura/);
    const pedidos = await requisicoesAoYoutubeFalso();
    expect(pedidos.some((p) => p.caminho.startsWith("/oembed"))).toBe(true);
  });
});

test.describe("leitor", () => {
  let estudo: { id: string; titulo: string };

  test.beforeAll(async () => {
    const titulo = `Estudo com vídeos ${sufixo}`;
    const { id } = await criarEstudoDireto({
      escopo: X.id,
      titulo,
      estado: "publicado",
      blocos: [
        { tipo: "texto", texto: "Texto antes dos vídeos." },
        { tipo: "video", videoId: VIDEO.OK1, videoTitulo: "Primeiro vídeo", comPrevia: true },
        { tipo: "video", videoId: VIDEO.OK2, videoTitulo: "Segundo vídeo", comPrevia: true },
        { tipo: "video", videoId: VIDEO.OK3, videoTitulo: "Terceiro vídeo" },
        { tipo: "texto", texto: "Texto depois dos vídeos." },
      ],
    });
    estudo = { id, titulo };
  });

  const bloco = (page: Page, titulo: string) => page.getByTestId("bloco-video").filter({ hasText: titulo });

  test("o bloco mostra título, imagem e Assistir em 16:9 na largura da tela, com o aviso do YouTube", async ({ page }) => {
    await entrarCom(page, px.email);
    await page.goto(`/estudos/${estudo.id}`);
    const b = bloco(page, "Primeiro vídeo");
    await expect(b.getByRole("button", { name: /^Assistir/ })).toBeVisible();
    await expect(b.locator("img")).toBeVisible();
    await expect(b).toContainText("Este vídeo é exibido pelo YouTube.");
    const midia = b.locator("div.aspect-video");
    const caixa = (await midia.boundingBox())!;
    const largura = page.viewportSize()!.width;
    expect(caixa.width).toBeGreaterThan(largura * 0.8);
    expect(caixa.width / caixa.height).toBeGreaterThan(1.7);
    expect(caixa.width / caixa.height).toBeLessThan(1.85);
    // o terceiro não tem imagem: cartão neutro com título e botão
    await expect(bloco(page, "Terceiro vídeo").locator("img")).toHaveCount(0);
    await expect(bloco(page, "Terceiro vídeo").getByRole("button", { name: /^Assistir/ })).toBeVisible();
  });

  test("ao tocar nasce o iframe do player com os atributos do contrato; tocar em um não carrega os outros", async ({ page }) => {
    await interceptarPlayer(page);
    await entrarCom(page, px.email);
    await page.goto(`/estudos/${estudo.id}`);
    await expect(page.locator("iframe")).toHaveCount(0);
    await bloco(page, "Primeiro vídeo").getByRole("button", { name: /^Assistir/ }).click();
    const quadro = page.locator("iframe");
    await expect(quadro).toHaveCount(1);
    await expect(quadro).toHaveAttribute("src", `https://www.youtube-nocookie.com/embed/${VIDEO.OK1}?autoplay=1&rel=0&playsinline=1`);
    await expect(quadro).toHaveAttribute("title", "Primeiro vídeo");
    await expect(quadro).toHaveAttribute("allow", "encrypted-media; picture-in-picture; fullscreen");
    await expect(quadro).toHaveAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    await expect(quadro).toHaveAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox");
    await expect(quadro).toHaveAttribute("allowfullscreen", "");
    // os outros continuam parados
    await expect(bloco(page, "Segundo vídeo").getByRole("button", { name: /^Assistir/ })).toBeVisible();
    await expect(bloco(page, "Terceiro vídeo").getByRole("button", { name: /^Assistir/ })).toBeVisible();
  });

  test("vídeo removido DEPOIS da publicação: mensagem clara e link; o resto do estudo segue intacto", async ({ page }) => {
    await entrarCom(page, px.email);
    await page.goto(`/estudos/${estudo.id}`);
    await mudarVideoFalso(VIDEO.OK2, "removido");
    await bloco(page, "Segundo vídeo").getByRole("button", { name: /^Assistir/ }).click();
    const b = bloco(page, "Segundo vídeo");
    await expect(b).toContainText("Este vídeo não está mais disponível no YouTube.");
    const link = b.getByRole("link", { name: "Tentar abrir no YouTube" });
    await expect(link).toHaveAttribute("href", `https://www.youtube.com/watch?v=${VIDEO.OK2}`);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(page.getByText("Texto antes dos vídeos.")).toBeVisible();
    await expect(page.getByText("Texto depois dos vídeos.")).toBeVisible();
    await expect(bloco(page, "Primeiro vídeo").getByRole("button", { name: /^Assistir/ })).toBeVisible();
  });

  test("verificação inconclusiva (YouTube com erro) ainda cria o iframe", async ({ page }) => {
    await interceptarPlayer(page);
    await entrarCom(page, px.email);
    await page.goto(`/estudos/${estudo.id}`);
    await mudarVideoFalso(VIDEO.OK3, "erro");
    await bloco(page, "Terceiro vídeo").getByRole("button", { name: /^Assistir/ }).click();
    await expect(page.locator("iframe")).toHaveAttribute("src", new RegExp(`/embed/${VIDEO.OK3}\\?`));
  });

  test("a ação de verificar recusa quem não pode ler o estudo, com a mesma resposta de vídeo removido", async ({ page, browser }) => {
    // PX toca em Assistir: capturo a chamada da ação (identificador e argumentos) para repeti-la como outra pessoa
    await interceptarPlayer(page);
    await entrarCom(page, px.email);
    await page.goto(`/estudos/${estudo.id}`);
    const pedido = page.waitForRequest((r) => r.method() === "POST" && r.headers()["next-action"] !== undefined);
    await bloco(page, "Primeiro vídeo").getByRole("button", { name: /^Assistir/ }).click();
    const chamada = await pedido;
    const cabecalhos = { "next-action": chamada.headers()["next-action"], "content-type": chamada.headers()["content-type"] ?? "text/plain;charset=UTF-8" };
    const corpo = chamada.postData() ?? "[]";

    const comoPx = await page.request.post(`/estudos/${estudo.id}`, { headers: cabecalhos, data: corpo });
    expect(await comoPx.text()).toMatch(/"situacao":"disponivel"/);

    const contexto = await browser.newContext({ ...(test.info().project.use as object) });
    const pagina = await contexto.newPage();
    await entrarCom(pagina, py.email); // PY não participa de X
    const comoPy = await pagina.request.post(`/estudos/${estudo.id}`, { headers: cabecalhos, data: corpo });
    expect(await comoPy.text()).toMatch(/"situacao":"indisponivel"/);
    await contexto.close();
  });
});
