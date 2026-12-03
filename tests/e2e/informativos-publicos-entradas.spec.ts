// T052 (História 6 da 008): entradas e saídas entre a página pública e o app. Só dados fictícios.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { entrarCom, sairDoApp } from "./ajuda/login";
import { criarInformativoDireto, criarMinisterio, criarPessoa, limparInformativos, vincular, type Pessoa } from "./ajuda/informativos";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const sufixo = `${Date.now()}`.slice(-8);
let adm: Pessoa, membro: Pessoa, pendente: Pessoa, recusada: Pessoa;
let ids: { publico: string; ministerio: string; rascunho: string; naoPublico: string };

test.beforeAll(async () => {
  await limparInformativos();
  adm = await criarPessoa("Adm", sufixo, { administrador: true });
  membro = await criarPessoa("Mb", sufixo);
  pendente = await criarPessoa("Pd", sufixo, { situacao: "pendente" });
  recusada = await criarPessoa("Rc", sufixo, { situacao: "recusado" });
  const min = await criarMinisterio(`Min ${sufixo}`);
  await vincular(membro.id, min.id, "participante");
  ids = {
    publico: await criarInformativoDireto({ ministerioId: null, titulo: `Público ${sufixo}`, publico: true }),
    ministerio: await criarInformativoDireto({ ministerioId: min.id, titulo: `Ministério ${sufixo}`, publico: false, comImagem: true }),
    rascunho: await criarInformativoDireto({ ministerioId: null, titulo: `Rascunho ${sufixo}`, publico: true, situacao: "rascunho", comImagem: true }),
    naoPublico: await criarInformativoDireto({ ministerioId: null, titulo: `Interno ${sufixo}`, publico: false, comImagem: true }),
  };
});

const normalizar = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<link[^>]*>/g, "")
    .replace(/\s(data-dpl-id|data-precedence|nonce|id)="[^"]*"/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ");

test("(a,b) a entrada leva à lista pública; na lista, 'Entrar' leva a /entrar", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByRole("link", { name: "Ver informativos públicos" }).click();
  await expect(page).toHaveURL(/\/informativos-publicos$/);
  await expect(page.getByRole("heading", { level: 1, name: "Informativos" })).toBeVisible();
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  await page.getByRole("banner").getByRole("link", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/entrar/);
});

test("(c,g) membro logado vê 'Ir para o app' e a MESMA lista do visitante; ao sair, volta o 'Entrar'", async ({ page, browser }) => {
  const visitante = await browser.newContext();
  const paginaVisitante = await visitante.newPage();
  await paginaVisitante.goto("/informativos-publicos");
  const listaVisitante = await paginaVisitante.locator("main").innerText();
  await visitante.close();

  await entrarCom(page, membro.email);
  await page.goto("/informativos-publicos");
  const ir = page.getByRole("banner").getByRole("link", { name: "Ir para o app" });
  await expect(ir).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Entrar" })).toHaveCount(0);
  expect(await page.locator("main").innerText()).toBe(listaVisitante);
  await expect(page.getByText(`Ministério ${sufixo}`)).toHaveCount(0);
  await expect(page.getByText(`Rascunho ${sufixo}`)).toHaveCount(0);

  await ir.click();
  await expect(page).not.toHaveURL(/informativos-publicos/);

  await sairDoApp(page);
  await page.goto("/informativos-publicos");
  await expect(page.getByRole("banner").getByRole("link", { name: "Entrar" })).toBeVisible();
});

test("(d) conta pendente e recusada: 'Ir para o app' e a lista pública normal", async ({ page }) => {
  for (const conta of [pendente, recusada]) {
    await entrarCom(page, conta.email);
    await page.goto("/informativos-publicos");
    await expect(page.getByRole("banner").getByRole("link", { name: "Ir para o app" })).toBeVisible();
    await expect(page.getByRole("link", { name: new RegExp(`Público ${sufixo}`) })).toBeVisible();
    await sairDoApp(page);
  }
});

test("(e,f) administrador logado: não público dá o MESMO 404 do visitante; público mostra o que o visitante vê, sem gestão", async ({ page, browser, request }) => {
  const visitante = await browser.newContext();
  const paginaVisitante = await visitante.newPage();

  await entrarCom(page, adm.email);
  for (const id of [ids.ministerio, ids.rascunho, ids.naoPublico]) {
    const logado = await page.goto(`/informativos-publicos/${id}`);
    expect(logado?.status(), id).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Informativo não disponível");
    // Só o botão do cabeçalho muda ("Ir para o app" x "Entrar"); o conteúdo da página é igual.
    const conteudoLogado = normalizar(await page.locator("main").innerHTML());
    const anonimo = await paginaVisitante.goto(`/informativos-publicos/${id}`);
    expect(anonimo?.status()).toBe(404);
    expect(conteudoLogado, `${id}: conteúdo igual ao do visitante`).toBe(normalizar(await paginaVisitante.locator("main").innerHTML()));
    // a imagem também dá 404 (a rota pública nem lê o login)
    const imagem = await page.request.get(`/informativos-publicos/${id}/imagem?t=leitura`);
    expect(imagem.status()).toBe(404);
  }

  await page.goto(`/informativos-publicos/${ids.publico}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Público ${sufixo}`);
  await expect(page.getByRole("link", { name: /Editar|Gerenciar|Arquivar/ })).toHaveCount(0);
  await expect(page.locator("main").getByRole("button")).toHaveCount(0);
  await visitante.close();
  void request;
});
