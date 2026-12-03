// T028 (História 2 da 008): o informativo completo, visto por um visitante SEM sessão. Conteúdo criado direto
// no banco. Só dados fictícios.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { clienteAdmin } from "./ajuda/admin";
import { criarInformativoDireto, haDias, limparInformativos } from "./ajuda/informativos";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const sufixo = `${Date.now()}`.slice(-6);

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async () => {
  await limparInformativos();
});

async function verificarAcessibilidade(page: import("@playwright/test").Page) {
  const resultado = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test("tocar no item abre o informativo completo, com texto formatado, imagem e descrição", async ({ page }) => {
  const titulo = `Culto especial ${sufixo}`;
  await criarInformativoDireto({
    ministerioId: null,
    titulo,
    publico: true,
    publicadoEm: haDias(2),
    texto: "Um **negrito** importante.\n\n- primeiro\n- segundo\n\nSaiba mais em https://exemplo.org/culto.",
    comImagem: true,
    imagemAlt: "Cartaz fictício do culto",
  });

  await page.goto("/informativos-publicos");
  await page.getByRole("link", { name: new RegExp(titulo) }).click();
  await expect(page).toHaveURL(/\/informativos-publicos\/[0-9a-f-]{36}$/);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(titulo);
  await expect(page.getByText(/Publicado em \d{1,2} de \w+ de \d{4}/)).toBeVisible();
  await expect(page.getByText("Editado em")).toHaveCount(0);
  await expect(page.locator("main strong")).toHaveText("negrito");
  await expect(page.locator("main li")).toHaveCount(2);

  const imagem = page.getByRole("img", { name: "Cartaz fictício do culto" });
  await expect(imagem).toBeVisible();
  await expect.poll(() => imagem.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);

  const link = page.getByRole("link", { name: "https://exemplo.org/culto" });
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  await expect(link).toHaveAttribute("rel", /noreferrer/);

  const corpo = await page.locator("main").innerText();
  for (const proibido of ["Novo", "Fixado", "Público", "Ministério", "Criado por"]) {
    expect(corpo, `não mostra "${proibido}"`).not.toContain(proibido);
  }
  await verificarAcessibilidade(page);
});

test("sem imagem: página completa, sem img, e acessível", async ({ page }) => {
  const id = await criarInformativoDireto({ ministerioId: null, titulo: `Sem imagem ${sufixo}`, publico: true });
  await page.goto(`/informativos-publicos/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Sem imagem ${sufixo}`);
  await expect(page.locator("main img")).toHaveCount(0);
  await verificarAcessibilidade(page);
});

test("'Editado em' só aparece quando o informativo foi editado", async ({ page }) => {
  const id = await criarInformativoDireto({ ministerioId: null, titulo: `Editado ${sufixo}`, publico: true, publicadoEm: haDias(3) });
  await clienteAdmin().from("informativos").update({ editado_em: haDias(1) }).eq("id", id);
  await page.goto(`/informativos-publicos/${id}`);
  await expect(page.getByText(/Editado em \d{1,2} de \w+ de \d{4}/)).toBeVisible();
});

test("o endereço é permanente: outro contexto vê o mesmo, e editar o título não muda o endereço", async ({ page, browser }) => {
  const id = await criarInformativoDireto({ ministerioId: null, titulo: `Permanente ${sufixo}`, publico: true });
  await page.goto(`/informativos-publicos/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Permanente ${sufixo}`);

  const outro = await browser.newContext();
  const pagina = await outro.newPage();
  await pagina.goto(new URL(`/informativos-publicos/${id}`, page.url()).toString());
  await expect(pagina.getByRole("heading", { level: 1 })).toHaveText(`Permanente ${sufixo}`);

  await clienteAdmin().from("informativos").update({ titulo: `Renomeado ${sufixo}` }).eq("id", id);
  await pagina.reload();
  await expect(pagina.getByRole("heading", { level: 1 })).toHaveText(`Renomeado ${sufixo}`);
  expect(pagina.url()).toContain(id);
  await outro.close();
});

test("imagem que falha ao carregar deixa o texto e a descrição", async ({ page }) => {
  const id = await criarInformativoDireto({ ministerioId: null, titulo: `Falha ${sufixo}`, publico: true, comImagem: true, imagemAlt: "Descrição que permanece" });
  await page.route("**/informativos-publicos/*/imagem*", (rota) => rota.abort());
  await page.goto(`/informativos-publicos/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Falha ${sufixo}`);
  await expect(page.getByText("Conteúdo fictício de teste.")).toBeVisible();
});
