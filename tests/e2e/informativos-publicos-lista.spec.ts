// T018 (História 1 da 008): a LISTA pública, vista por um visitante SEM sessão (contexto limpo). O conteúdo é
// criado direto no banco. Só dados fictícios.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { criarInformativoDireto, criarInformativosPublicosEmLote, haDias, limparInformativos } from "./ajuda/informativos";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const sufixo = `${Date.now()}`.slice(-6);

// Visitante de verdade: nenhum cookie, nenhuma sessão (o contexto do Playwright já começa limpo).
test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async () => {
  await limparInformativos();
});

test("lista só os públicos, fixado no topo e depois do mais recente ao mais antigo, sem selos nem autor", async ({ page }) => {
  const antigo = `Antigo ${sufixo}`;
  const recente = `Recente ${sufixo}`;
  const fixado = `Fixado ${sufixo}`;
  await criarInformativoDireto({ ministerioId: null, titulo: antigo, publico: true, publicadoEm: haDias(20), texto: "Texto do antigo." });
  await criarInformativoDireto({ ministerioId: null, titulo: recente, publico: true, publicadoEm: haDias(1), texto: "Texto do **recente**.", comImagem: true });
  await criarInformativoDireto({ ministerioId: null, titulo: fixado, publico: true, fixado: true, publicadoEm: haDias(30) });
  const naoPublico = `Interno ${sufixo}`;
  await criarInformativoDireto({ ministerioId: null, titulo: naoPublico, publico: false });
  await criarInformativoDireto({ ministerioId: null, titulo: `Rascunho ${sufixo}`, publico: true, situacao: "rascunho" });

  await page.goto("/informativos-publicos");
  await expect(page.getByRole("heading", { level: 1, name: "Informativos" })).toBeVisible();
  await expect(page.getByRole("banner").getByText("Igreja Metodista no Butantã")).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Entrar" })).toBeVisible();

  const itens = page.getByRole("listitem").filter({ has: page.getByRole("link") });
  const textos = await itens.allInnerTexts();
  expect(textos).toHaveLength(3);
  expect(textos[0]).toContain(fixado);
  expect(textos[1]).toContain(recente);
  expect(textos[2]).toContain(antigo);
  expect(textos[1]).toMatch(/Publicado em \d{1,2} de \w+ de \d{4}/);
  expect(textos[1]).toContain("Texto do recente.");
  await expect(page.getByText(naoPublico)).toHaveCount(0);
  await expect(page.getByText(`Rascunho ${sufixo}`)).toHaveCount(0);

  // a miniatura só do que tem imagem
  await expect(itens.nth(1).getByRole("img")).toHaveCount(1);
  await expect(itens.nth(2).getByRole("img")).toHaveCount(0);

  // nada de selos, autor, ministério ou "Público"
  const corpo = await page.locator("main").innerText();
  for (const proibido of ["Novo", "Fixado", "Público", "Ministério", "Autor", "Criado por"]) {
    expect(corpo.replace(fixado, "").replace(naoPublico, ""), `não mostra "${proibido}"`).not.toContain(proibido);
  }

  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("25 públicos: 10 itens, 'Carregar mais' traz mais 10 sem repetir e some na última página", async ({ page }) => {
  await criarInformativosPublicosEmLote(25, `Lote ${sufixo}`);
  await page.goto("/informativos-publicos");
  const itens = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: new RegExp(`Lote ${sufixo}`) }) });
  await expect(itens).toHaveCount(10);

  await page.getByRole("link", { name: "Carregar mais" }).click();
  await expect(page).toHaveURL(/limite=20/);
  await expect(itens).toHaveCount(20);
  const titulos = (await itens.allInnerTexts()).map((t) => t.split("\n")[0]);
  expect(new Set(titulos).size).toBe(20); // nenhum repetido
  expect(titulos[0]).toBe(`Lote ${sufixo} 001`);
  expect(titulos[19]).toBe(`Lote ${sufixo} 020`);

  await page.getByRole("link", { name: "Carregar mais" }).click();
  await expect(itens).toHaveCount(25);
  await expect(page.getByRole("link", { name: "Carregar mais" })).toHaveCount(0);
});

test("sem informativos públicos: mensagem de lista vazia e nenhum botão de carregar", async ({ page }) => {
  await criarInformativoDireto({ ministerioId: null, titulo: `Interno ${sufixo}`, publico: false });
  await page.goto("/informativos-publicos");
  await expect(page.getByText("Não há informativos no momento.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Carregar mais" })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});

test("limite quebrado ou absurdo na URL não dá erro", async ({ page }) => {
  await criarInformativosPublicosEmLote(12, `Lim ${sufixo}`);
  for (const q of ["?limite=abc", "?limite=-5", "?limite=0", "?limite=15", "?limite=999999"]) {
    const resposta = await page.goto(`/informativos-publicos${q}`);
    expect(resposta?.status(), q).toBe(200);
  }
});
