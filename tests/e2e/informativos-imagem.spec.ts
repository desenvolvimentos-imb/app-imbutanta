// T038 (História 2 da 007): imagem do informativo, no celular. A foto é gerada NO NAVEGADOR (canvas com
// ruído, ~4000x3000, vários MB) e anexada pelo seletor; o app a reduz antes de enviar. Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarMinisterio, criarPessoa, limparInformativos, vincular, type Pessoa } from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-8);
let lx: Pessoa, px: Pessoa;
let X: { id: string; nome: string };

test.beforeAll(async () => {
  await limparInformativos();
  lx = await criarPessoa("Lx", sufixo);
  px = await criarPessoa("Px", sufixo);
  X = await criarMinisterio(`Ministério X ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(px.id, X.id, "participante");
});

/** Uma "foto" grande: blocos coloridos aleatórios de 4 px em 4000x3000, em JPEG de alta qualidade. */
async function gerarFotoGrande(page: Page): Promise<Buffer> {
  const base64 = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 4000;
    canvas.height = 3000;
    const ctx = canvas.getContext("2d")!;
    for (let y = 0; y < 3000; y += 4) {
      for (let x = 0; x < 4000; x += 4) {
        ctx.fillStyle = `rgb(${(Math.random() * 256) | 0},${(Math.random() * 256) | 0},${(Math.random() * 256) | 0})`;
        ctx.fillRect(x, y, 4, 4);
      }
    }
    const blob: Blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.95));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binario = "";
    for (let i = 0; i < bytes.length; i += 32768) binario += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(binario);
  });
  return Buffer.from(base64, "base64");
}

const URL_EDICAO = /\/informativos\/gerenciar\/[0-9a-f-]{36}\?alerta=/;

async function criarRascunho(page: Page, titulo: string): Promise<string> {
  await page.goto("/informativos/gerenciar/novo");
  await page.getByLabel("Título", { exact: true }).fill(titulo);
  await page.getByLabel("Texto", { exact: true }).fill("Texto fictício com imagem.");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.waitForURL(URL_EDICAO);
  return /gerenciar\/([0-9a-f-]{36})/.exec(page.url())![1];
}

async function tamanhosGuardados(id: string): Promise<{ leitura: number; miniatura: number } | null> {
  const { data, error } = await clienteAdmin()
    .from("imagens_informativo")
    .select("leitura, miniatura")
    .eq("informativo_id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  // o PostgREST devolve bytea como "\x" + hexadecimal
  const bytes = (hex: string) => (hex.length - 2) / 2;
  return { leitura: bytes(data.leitura as string), miniatura: bytes(data.miniatura as string) };
}

test("foto grande: sem descrição é recusada; com descrição é guardada reduzida e aparece na lista e na leitura", async ({ page }) => {
  test.setTimeout(120_000);
  const titulo = `Com foto ${sufixo}`;
  const descricao = "Equipe reunida no pátio da igreja (foto fictícia)";
  await entrarCom(page, lx.email);
  const id = await criarRascunho(page, titulo);
  await page.goto(`/informativos/gerenciar/${id}`);

  const foto = await gerarFotoGrande(page);
  expect(foto.length, "a foto de teste tem vários MB").toBeGreaterThan(1_000_000);
  expect(foto.length, "e cabe no limite de 10 MB do app").toBeLessThan(10 * 1024 * 1024);

  await page.locator("#imagem-arquivo").setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: foto });
  await expect(page.getByText("Preparando a imagem…")).toHaveCount(0, { timeout: 60_000 });
  await expect(page.getByLabel("Descrição da imagem (para quem usa leitor de tela)")).toBeVisible();

  // sem a descrição: recusado com mensagem clara
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Escreva uma descrição curta da imagem, para quem usa leitor de tela.").last()).toBeVisible();
  expect(await tamanhosGuardados(id)).toBeNull();

  // com a descrição: guardada, reduzida (≤ 500 KB e miniatura ≤ 60 KB)
  await page.getByLabel("Descrição da imagem (para quem usa leitor de tela)").fill(descricao);
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.waitForURL(URL_EDICAO);
  await expect(page.getByText("Alterações salvas.")).toBeVisible();
  const guardado = await tamanhosGuardados(id);
  expect(guardado).not.toBeNull();
  expect(guardado!.leitura).toBeLessThanOrEqual(512000);
  expect(guardado!.miniatura).toBeLessThanOrEqual(61440);
  expect(guardado!.leitura, "a imagem foi reduzida, não é a foto original").toBeLessThan(foto.length / 4);
  console.log(`[informativos] foto de ${(foto.length / 1024 / 1024).toFixed(1)} MB guardada: leitura ${(guardado!.leitura / 1024).toFixed(0)} KB, miniatura ${(guardado!.miniatura / 1024).toFixed(0)} KB`);

  // publica; o membro vê a miniatura na lista e a imagem (com alt) na leitura
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Informativo publicado.")).toBeVisible();
  await sairDoApp(page);
  await entrarCom(page, px.email);
  await page.goto("/informativos");
  const miniatura = page.locator(`img[alt="${descricao}"]`).first();
  await expect(miniatura).toBeVisible();
  await expect.poll(() => miniatura.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.goto(`/informativos/${id}`);
  const leitura = page.locator(`img[alt="${descricao}"]`);
  await expect(leitura).toBeVisible();
  await expect.poll(() => leitura.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test("arquivo que não é imagem é recusado com mensagem clara", async ({ page }) => {
  await entrarCom(page, lx.email);
  await page.goto("/informativos/gerenciar/novo");
  await page.locator("#imagem-arquivo").setInputFiles({ name: "documento.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 fictício") });
  await expect(page.getByText("Escolha uma imagem JPEG, PNG ou WebP.")).toBeVisible();
  await expect(page.getByLabel("Descrição da imagem (para quem usa leitor de tela)")).toHaveCount(0);

  // imagem "falsa" (texto com tipo de imagem): o navegador não consegue abri-la
  await page.locator("#imagem-arquivo").setInputFiles({ name: "falsa.png", mimeType: "image/png", buffer: Buffer.from("isto não é uma imagem") });
  await expect(page.getByText(/Não foi possível abrir esta imagem/)).toBeVisible();
});

test("trocar substitui (o endereço da imagem muda) e remover apaga a imagem e a descrição", async ({ page }) => {
  test.setTimeout(120_000);
  const titulo = `Trocar foto ${sufixo}`;
  await entrarCom(page, lx.email);
  const id = await criarRascunho(page, titulo);
  await page.goto(`/informativos/gerenciar/${id}`);

  const foto = await gerarFotoGrande(page);
  await page.locator("#imagem-arquivo").setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: foto });
  await expect(page.getByText("Preparando a imagem…")).toHaveCount(0, { timeout: 60_000 });
  await page.getByLabel("Descrição da imagem (para quem usa leitor de tela)").fill("Primeira descrição");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.waitForURL(URL_EDICAO);
  const versao1 = await page.locator("img[src*='t=miniatura']").getAttribute("src");
  expect(versao1).toContain("v=");

  // trocar
  const outra = await gerarFotoGrande(page);
  await page.locator("#imagem-arquivo").setInputFiles({ name: "b.jpg", mimeType: "image/jpeg", buffer: outra });
  await expect(page.getByText("Preparando a imagem…")).toHaveCount(0, { timeout: 60_000 });
  await page.getByLabel("Descrição da imagem (para quem usa leitor de tela)").fill("Segunda descrição");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Alterações salvas.")).toBeVisible();
  await expect.poll(async () => page.locator("img[src*='t=miniatura']").getAttribute("src")).not.toBe(versao1);
  await expect(page.getByLabel("Descrição da imagem (para quem usa leitor de tela)")).toHaveValue("Segunda descrição");
  expect(await tamanhosGuardados(id)).not.toBeNull();

  // remover
  await page.getByRole("button", { name: "Remover imagem" }).click();
  await expect(page.getByText("A imagem será removida quando você salvar.")).toBeVisible();
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  // o aviso "Alterações salvas." já estava na tela da gravação anterior: espera o formulário ser recarregado
  await expect(page.getByText("A imagem será removida quando você salvar.")).toHaveCount(0);
  await expect(page.getByLabel("Descrição da imagem (para quem usa leitor de tela)")).toHaveCount(0);
  await expect.poll(() => tamanhosGuardados(id)).toBeNull();
  const { data } = await clienteAdmin().from("informativos").select("imagem_alt, imagem_versao").eq("id", id).single();
  expect(data).toEqual({ imagem_alt: null, imagem_versao: null });
});
