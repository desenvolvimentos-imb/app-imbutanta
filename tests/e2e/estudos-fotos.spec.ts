// T071 (História 5 da 010): fotos e capa dentro de um estudo, no celular. Autor: escolher fotos (geradas NO NAVEGADOR, grandes),
// descrição obrigatória, formato e tamanho recusados com mensagem clara, limite de fotos, reordenar e remover, falha de rede sem
// perder nada. Leitor: galeria ampliada (Fechar, Anterior, Próxima, "Foto 2 de 7", Esc, foco de volta). Só dados fictícios.
import { expect, test, type Page } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { entrarCom } from "./ajuda/login";
import { criarEstudoDireto, limparEstudos } from "./ajuda/estudos";
import { criarMinisterio, criarPessoa, vincular, type Pessoa } from "./ajuda/informativos";

const sufixo = `${Date.now()}`.slice(-8);
let lx: Pessoa, px: Pessoa;
let X: { id: string; nome: string };

test.beforeAll(async () => {
  await limparEstudos();
  lx = await criarPessoa("LxFoto", sufixo);
  px = await criarPessoa("PxFoto", sufixo);
  X = await criarMinisterio(`Ministério X Foto ${sufixo}`);
  await vincular(lx.id, X.id, "lider");
  await vincular(px.id, X.id, "participante");
});

type Arquivo = { name: string; mimeType: string; buffer: Buffer };

/** Uma imagem gerada no navegador: blocos coloridos aleatórios de 4 px (não comprime bem, como uma foto de verdade). */
async function gerarImagem(page: Page, largura: number, altura: number, tipo: "image/jpeg" | "image/png", nome: string): Promise<Arquivo> {
  const base64 = await page.evaluate(
    async ({ largura, altura, tipo }) => {
      const canvas = document.createElement("canvas");
      canvas.width = largura;
      canvas.height = altura;
      const ctx = canvas.getContext("2d")!;
      for (let y = 0; y < altura; y += 4) {
        for (let x = 0; x < largura; x += 4) {
          ctx.fillStyle = `rgb(${(Math.random() * 256) | 0},${(Math.random() * 256) | 0},${(Math.random() * 256) | 0})`;
          ctx.fillRect(x, y, 4, 4);
        }
      }
      const blob: Blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b!), tipo, 0.9));
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binario = "";
      for (let i = 0; i < bytes.length; i += 32768) binario += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return btoa(binario);
    },
    { largura, altura, tipo },
  );
  return { name: nome, mimeType: tipo, buffer: Buffer.from(base64, "base64") };
}

const URL_EDICAO = /\/estudos\/gerenciar\/([0-9a-f-]{36})(\?|$)/;
const salvar = (page: Page) => page.getByRole("button", { name: "Salvar", exact: true });
const arquivosDasFotos = (page: Page, bloco = 1) => page.getByLabel(`Arquivos das fotos do bloco ${bloco}`);

async function novoEstudoComFotos(page: Page, titulo: string) {
  await page.goto("/estudos/gerenciar/novo");
  await page.getByLabel("Título", { exact: true }).fill(titulo);
  await page.getByLabel("Resumo", { exact: true }).fill("Resumo fictício do estudo com fotos.");
  await page.getByRole("button", { name: "Adicionar fotos" }).click();
}

test("fotos grandes e capa: sem descrição não salva; com descrição são guardadas reduzidas e aparecem na leitura", async ({ page }) => {
  test.setTimeout(180_000);
  await entrarCom(page, lx.email);
  await novoEstudoComFotos(page, `Com fotos ${sufixo}`);

  const grande = await gerarImagem(page, 3000, 2000, "image/jpeg", "grande.jpg");
  const png = await gerarImagem(page, 1600, 1200, "image/png", "figura.png");
  expect(grande.buffer.length).toBeGreaterThan(1_000_000);

  await arquivosDasFotos(page).setInputFiles([grande, png]);
  await expect(page.getByTestId("foto-editor")).toHaveCount(2);
  await page.getByLabel("Arquivo da capa").setInputFiles(grande);
  await expect(page.getByLabel(/^Descrição da capa/)).toBeVisible();

  // sem nenhuma descrição: recusa e mantém tudo na tela
  await salvar(page).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page).toHaveURL(/\/estudos\/gerenciar\/novo/);
  await expect(page.getByTestId("foto-editor")).toHaveCount(2);

  await page.getByLabel(/^Descrição da capa/).fill("Capa do estudo (imagem fictícia)");
  await page.getByLabel(/^Descrição da foto 1/).fill("Primeira foto fictícia");
  // ainda falta a descrição da foto 2
  await salvar(page).click();
  await expect(page.getByRole("alert").filter({ hasText: /descri/i }).first()).toBeVisible();
  await expect(page).toHaveURL(/\/estudos\/gerenciar\/novo/);

  await page.getByLabel(/^Descrição da foto 2/).fill("Segunda foto fictícia");
  await page.getByLabel(/^Legenda da foto 2/).fill("Legenda da segunda foto");
  await salvar(page).click();
  await page.waitForURL(URL_EDICAO);
  const id = URL_EDICAO.exec(page.url())![1];

  // guardadas REDUZIDAS (a de ~MBs vira ≤ 500 KB; a miniatura da capa ≤ 60 KB) e só com JPEG
  const { data, error } = await clienteAdmin().from("imagens_estudo").select("papel, descricao, leitura, miniatura").eq("estudo_id", id);
  if (error) throw error;
  const bytes = (hex: unknown) => ((hex as string).length - 2) / 2;
  expect(data).toHaveLength(3);
  for (const imagem of data!) {
    expect(bytes(imagem.leitura)).toBeLessThanOrEqual(512000);
    expect((imagem.leitura as string).startsWith("\\xffd8ff")).toBe(true);
    if (imagem.papel === "capa") expect(bytes(imagem.miniatura)).toBeLessThanOrEqual(61440);
    else expect(imagem.miniatura).toBeNull();
  }

  // publicado, o leitor vê as fotos com a descrição como texto alternativo e a legenda
  await clienteAdmin().from("estudos").update({ situacao: "publicado", publicado_em: new Date().toISOString() }).eq("id", id);
  await page.goto(`/estudos/${id}`);
  await expect(page.getByAltText("Primeira foto fictícia")).toBeVisible();
  await expect(page.getByAltText("Segunda foto fictícia")).toBeVisible();
  await expect(page.getByAltText("Capa do estudo (imagem fictícia)")).toBeVisible();
  await expect(page.getByText("Legenda da segunda foto")).toBeVisible();
});

test("arquivo que não é imagem, formato fora da lista e arquivo grande demais são recusados com mensagem clara", async ({ page }) => {
  await entrarCom(page, lx.email);
  await novoEstudoComFotos(page, `Recusas ${sufixo}`);

  await arquivosDasFotos(page).setInputFiles({ name: "documento.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 fictício") });
  await expect(page.getByRole("alert").filter({ hasText: "Escolha uma imagem JPEG, PNG ou WebP." })).toBeVisible();
  await arquivosDasFotos(page).setInputFiles({ name: "animacao.gif", mimeType: "image/gif", buffer: Buffer.from("GIF89a") });
  await expect(page.getByRole("alert").filter({ hasText: "Escolha uma imagem JPEG, PNG ou WebP." })).toBeVisible();
  await arquivosDasFotos(page).setInputFiles({ name: "enorme.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(10 * 1024 * 1024 + 1) });
  await expect(page.getByRole("alert").filter({ hasText: "10 MB" })).toBeVisible();
  // um arquivo com cara de imagem, mas que não é: não abre e é recusado
  await arquivosDasFotos(page).setInputFiles({ name: "falsa.jpg", mimeType: "image/jpeg", buffer: Buffer.from("isto não é uma imagem") });
  await expect(page.getByRole("alert").filter({ hasText: "Não foi possível abrir esta imagem" })).toBeVisible();
  await expect(page.getByTestId("foto-editor")).toHaveCount(0);
});

test("o limite de 20 fotos por estudo (contando a capa) é explicado e respeitado", async ({ page }) => {
  test.setTimeout(120_000);
  await entrarCom(page, lx.email);
  await novoEstudoComFotos(page, `Limite ${sufixo}`);
  await expect(page.getByText(/até 20 fotos, contando a capa/)).toBeVisible();

  const pequena = await gerarImagem(page, 240, 160, "image/png", "p.png");
  const muitas = Array.from({ length: 21 }, (_, i) => ({ ...pequena, name: `p${i + 1}.png` }));
  await arquivosDasFotos(page).setInputFiles(muitas);
  await expect(page.getByTestId("foto-editor")).toHaveCount(20);
  await expect(page.getByRole("alert").filter({ hasText: "20 fotos" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Escolher mais fotos/ })).toBeDisabled();
  // a capa também usa uma vaga: com o limite cheio, não dá para escolher a primeira capa
  await expect(page.getByRole("button", { name: "Escolher capa" })).toBeDisabled();

  // removendo uma, volta a caber uma
  await page.getByRole("button", { name: "Remover foto 20 do bloco 1" }).click();
  await expect(page.getByTestId("foto-editor")).toHaveCount(19);
  await expect(page.getByRole("button", { name: "Escolher capa" })).toBeEnabled();
});

test("reordenar e remover fotos: a ordem e o que sobrou ficam como na tela depois de salvar", async ({ page }) => {
  test.setTimeout(120_000);
  await entrarCom(page, lx.email);
  await novoEstudoComFotos(page, `Ordem ${sufixo}`);
  const imagens = await Promise.all(["a", "b", "c"].map((n) => gerarImagem(page, 320, 240, "image/png", `${n}.png`)));
  await arquivosDasFotos(page).setInputFiles(imagens);
  await expect(page.getByTestId("foto-editor")).toHaveCount(3);
  for (const [i, nome] of ["Foto A", "Foto B", "Foto C"].entries()) await page.getByLabel(new RegExp(`^Descrição da foto ${i + 1}`)).fill(nome);

  await expect(page.getByRole("button", { name: "Subir foto 1 do bloco 1" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Descer foto 3 do bloco 1" })).toBeDisabled();
  await page.getByRole("button", { name: "Descer foto 1 do bloco 1" }).click(); // B A C
  await page.getByRole("button", { name: "Subir foto 3 do bloco 1" }).click(); // B C A
  await page.getByRole("button", { name: "Remover foto 2 do bloco 1" }).click(); // B A
  await expect(page.getByTestId("foto-editor")).toHaveCount(2);
  await expect(page.getByLabel(/^Descrição da foto 1/)).toHaveValue("Foto B");
  await expect(page.getByLabel(/^Descrição da foto 2/)).toHaveValue("Foto A");

  await salvar(page).click();
  await page.waitForURL(URL_EDICAO);
  await expect(page.getByTestId("foto-editor")).toHaveCount(2);
  await expect(page.getByLabel(/^Descrição da foto 1/)).toHaveValue("Foto B");
  await expect(page.getByLabel(/^Descrição da foto 2/)).toHaveValue("Foto A");
});

test("falha de rede ao salvar não perde as fotos; a nova tentativa funciona e não reenvia o que já subiu", async ({ page }) => {
  test.setTimeout(120_000);
  await entrarCom(page, lx.email);
  await novoEstudoComFotos(page, `Rede ${sufixo}`);
  const imagens = await Promise.all(["a", "b"].map((n) => gerarImagem(page, 320, 240, "image/png", `${n}.png`)));
  await arquivosDasFotos(page).setInputFiles(imagens);
  await page.getByLabel(/^Descrição da foto 1/).fill("Rede A");
  await page.getByLabel(/^Descrição da foto 2/).fill("Rede B");

  // 1ª tentativa: a 1ª foto sobe e a conexão cai na 2ª chamada
  let chamadas = 0;
  let derrubar = true;
  await page.route("**/estudos/gerenciar/novo", async (rota) => {
    if (rota.request().method() !== "POST") return rota.continue();
    chamadas += 1;
    if (derrubar && chamadas === 2) return rota.abort("internetdisconnected");
    return rota.continue();
  });
  await salvar(page).click();
  await expect(page.getByRole("alert").filter({ hasText: "Sem conexão" })).toBeVisible();
  await expect(page.getByTestId("foto-editor")).toHaveCount(2);
  await expect(page.getByLabel(/^Descrição da foto 2/)).toHaveValue("Rede B");
  expect(chamadas).toBe(2);

  derrubar = false;
  chamadas = 0;
  await salvar(page).click();
  await page.waitForURL(URL_EDICAO);
  // só a 2ª foto subiu de novo, mais o salvamento: 2 chamadas (a 1ª foto NÃO foi reenviada)
  expect(chamadas).toBe(2);
  await expect(page.getByTestId("foto-editor")).toHaveCount(2);
});

test.describe("leitor: galeria ampliada", () => {
  let estudoId: string;
  test.beforeAll(async () => {
    const criado = await criarEstudoDireto({
      escopo: null,
      titulo: `Galeria ${sufixo}`,
      blocos: [
        { tipo: "fotos", fotos: [{ descricao: "Foto alfa" }, { descricao: "Foto beta", legenda: "Legenda da beta" }] },
        { tipo: "texto", texto: "Texto entre os blocos de fotos." },
        { tipo: "fotos", fotos: [{ descricao: "Foto gama" }] },
      ],
    });
    estudoId = criado.id;
  });

  test("toque abre a foto ampliada; Próxima e Anterior passam por TODAS as fotos do estudo; Esc fecha e o foco volta", async ({ page }) => {
    await entrarCom(page, px.email);
    await page.goto(`/estudos/${estudoId}`);
    await expect(page.getByText("Legenda da beta")).toBeVisible();

    const botaoBeta = page.getByRole("button", { name: /Foto beta/ });
    await botaoBeta.click();
    const dialogo = page.getByRole("dialog", { name: "Foto ampliada" });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByText("Foto 2 de 3")).toBeVisible();
    await expect(dialogo.getByTestId("foto-ampliada")).toHaveAttribute("alt", "Foto beta");
    await expect(dialogo.getByText("Legenda da beta")).toBeVisible();

    await dialogo.getByRole("button", { name: "Próxima" }).click();
    await expect(dialogo.getByText("Foto 3 de 3")).toBeVisible();
    await expect(dialogo.getByTestId("foto-ampliada")).toHaveAttribute("alt", "Foto gama"); // do OUTRO bloco
    await expect(dialogo.getByRole("button", { name: "Próxima" })).toBeDisabled();
    await dialogo.getByRole("button", { name: "Anterior" }).click();
    await page.keyboard.press("ArrowLeft");
    await expect(dialogo.getByText("Foto 1 de 3")).toBeVisible();
    await expect(dialogo.getByRole("button", { name: "Anterior" })).toBeDisabled();
    await page.keyboard.press("ArrowRight");
    await expect(dialogo.getByText("Foto 2 de 3")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialogo).toBeHidden();
    await expect(botaoBeta).toBeFocused(); // o foco volta para a foto que abriu
  });

  test("o botão Fechar fecha a foto ampliada", async ({ page }) => {
    await entrarCom(page, px.email);
    await page.goto(`/estudos/${estudoId}`);
    const botaoAlfa = page.getByRole("button", { name: /Foto alfa/ });
    await botaoAlfa.click();
    const dialogo = page.getByRole("dialog", { name: "Foto ampliada" });
    await expect(dialogo.getByText("Foto 1 de 3")).toBeVisible();
    await dialogo.getByRole("button", { name: "Fechar" }).click();
    await expect(dialogo).toBeHidden();
    await expect(botaoAlfa).toBeFocused();
  });
});
